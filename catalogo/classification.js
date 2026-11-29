(function (root, factory) {
    if (typeof module === "object" && module.exports) module.exports = factory();
    else root.ProductClassification = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";
    const own = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
    const token = value => String(value || "").trim().toLocaleLowerCase("it");
    const equal = (a, b) => token(a) === token(b);
    const clone = value => JSON.parse(JSON.stringify(value));
    const list = value => Array.isArray(value) ? value : [];
    function unique(values, strict = false) {
        if (strict && (!Array.isArray(values) || values.some(value => typeof value !== "string" || !value.trim()))) throw new Error("Classificazione non valida: usa elenchi di nomi non vuoti.");
        const result = [];
        for (const value of list(values)) {
            const name = String(value || "").trim();
            if (name && !result.some(item => equal(item, name))) result.push(name);
        }
        return result;
    }
    function lookup(map, name) { const key = Object.keys(map || {}).find(key => equal(key, name)); return key === undefined ? undefined : map[key]; }
    function translatedCategory(name, options) { return lookup(options.categoryLabelsEn, name) || name; }
    function translatedSubcategory(category, name, options) { return lookup(lookup(options.subcategoryLabelsEnByCategory, category), name) || lookup(options.subcategoryLabelsEn, name) || name; }
    function parseAssignments(values, options) {
        if (!Array.isArray(values)) throw new Error("Classificazione non valida: categoryAssignments deve essere un array.");
        const result = [];
        for (const value of values) {
            if (!value || typeof value !== "object" || Array.isArray(value) || typeof value.category !== "string" || !value.category.trim()) throw new Error("Categoria assegnata non valida.");
            const category = value.category.trim(), names = unique(value.subcategories, true);
            if (value.categoryEn !== undefined && typeof value.categoryEn !== "string") throw new Error("Traduzione categoria non valida.");
            if (value.subcategoriesEn !== undefined && (!Array.isArray(value.subcategoriesEn) || value.subcategoriesEn.some(name => typeof name !== "string") || value.subcategoriesEn.length !== value.subcategories.length)) throw new Error("Traduzioni sottocategorie non valide.");
            const entry = { category, subcategories: names, categoryEn: value.categoryEn?.trim() || translatedCategory(category, options),
                subcategoriesEn: names.map(name => value.subcategoriesEn?.[value.subcategories.findIndex(item => equal(item, name))]?.trim() || translatedSubcategory(category, name, options)) };
            if (result.some(item => equal(item.category, category))) throw new Error("Categoria assegnata ripetuta.");
            if (names.length !== value.subcategories.length) throw new Error("Sottocategoria assegnata ripetuta.");
            result.push(entry);
        }
        return result;
    }
    function readClassification(product = {}, options = {}) {
        if (!product || typeof product !== "object" || Array.isArray(product)) throw new Error("Classificazione prodotto non valida.");
        let assignments, unresolved = unique(product.unresolvedSubcategories, own(product, "unresolvedSubcategories")), legacy = product.legacyClassification;
        const explicit = own(product, "categoryAssignments") || own(product, "classificationVersion");
        if (explicit) {
            if (product.classificationVersion !== 2 || !own(product, "categoryAssignments")) throw new Error("Versione o formato esplicito della classificazione non supportato.");
            assignments = parseAssignments(product.categoryAssignments, options);
        } else {
            const categories = unique(list(product.categories).length ? product.categories : [product.category].filter(Boolean));
            const oldSubs = unique(own(product, "subcategories") ? product.subcategories : (Array.isArray(product.subcategory) ? product.subcategory : String(product.subcategory || "").split(",")));
            assignments = categories.map((category, index) => ({ category, subcategories: [], categoryEn: list(product.categoriesEn)[index] || (equal(category, product.category) ? product.categoryEn : "") || translatedCategory(category, options), subcategoriesEn: [] }));
            oldSubs.forEach((name, index) => {
                const candidates = categories.length === 1 ? assignments : assignments.filter(entry => unique(lookup(options.subcategoriesByCategory, entry.category)).some(value => equal(value, name)));
                if (candidates.length === 1) {
                    const entry = candidates[0]; entry.subcategories.push(name);
                    entry.subcategoriesEn.push(list(product.subcategoriesEn)[index] || translatedSubcategory(entry.category, name, options));
                } else if (!unresolved.some(value => equal(value, name))) unresolved.push(name);
            });
            if (unresolved.length && !legacy) legacy = Object.fromEntries(["category", "categories", "subcategory", "subcategories", "categoryEn", "categoriesEn", "subcategoriesEn"].filter(key => own(product, key)).map(key => [key, clone(product[key])]));
        }
        const primary = assignments.find(entry => equal(entry.category, product.category));
        if (explicit && product.category && !primary) throw new Error("La categoria principale deve appartenere alle assegnazioni.");
        const category = primary?.category || assignments[0]?.category || "";
        const union = [], unionEn = [];
        for (const entry of assignments) entry.subcategories.forEach((name, index) => { if (!union.some(value => equal(value, name))) { union.push(name); unionEn.push(entry.subcategoriesEn[index]); } });
        return { classificationVersion: 2, categoryAssignments: assignments, category, categories: assignments.map(entry => entry.category),
            categoryEn: assignments.find(entry => entry.category === category)?.categoryEn || "", categoriesEn: assignments.map(entry => entry.categoryEn),
            subcategories: union, subcategoriesEn: unionEn, unresolvedSubcategories: unresolved, classificationNeedsReview: unresolved.length > 0 || product.classificationNeedsReview === true,
            ...(legacy ? { legacyClassification: clone(legacy) } : {}) };
    }
    function projectClassification(product = {}, options = {}) { return { ...product, ...readClassification(product, options) }; }
    function sameNames(a, b) { const left = unique(a).map(token).sort(), right = unique(b).map(token).sort(); return JSON.stringify(left) === JSON.stringify(right); }
    function updateClassification(existing = {}, patch = {}, options = {}) {
        const current = readClassification(existing, options);
        let input;
        const explicit = own(patch, "categoryAssignments") || own(patch, "classificationVersion");
        if (explicit) {
            if (patch.classificationVersion !== 2 || !Array.isArray(patch.categoryAssignments)) throw new Error("Formato esplicito della classificazione non valido.");
            parseAssignments(patch.categoryAssignments, options);
            const enriched = patch.categoryAssignments.map(entry => {
                if (!entry || typeof entry !== "object" || !Array.isArray(entry.subcategories)) return entry;
                const previous = current.categoryAssignments.find(old => equal(old.category, entry.category));
                return { ...entry, categoryEn: entry.categoryEn || previous?.categoryEn,
                    subcategoriesEn: entry.subcategories.map((name, index) => entry.subcategoriesEn?.[index] || previous?.subcategoriesEn?.[previous.subcategories.findIndex(old => equal(old, name))] || translatedSubcategory(entry.category, name, options)) };
            });
            const preferred = own(patch, "category") ? patch.category : (enriched.some(entry => equal(entry?.category, current.category)) ? current.category : "");
            input = { ...current, ...patch, category: preferred, categoryAssignments: enriched,
                classificationNeedsReview: own(patch, "unresolvedSubcategories") ? list(patch.unresolvedSubcategories).length > 0 : current.classificationNeedsReview };
        } else {
            const changed = (own(patch, "category") && !equal(patch.category, current.category))
                || (own(patch, "categories") && list(patch.categories).length > 0 && !sameNames(patch.categories, current.categories))
                || (own(patch, "subcategories") && !sameNames(patch.subcategories, current.subcategories))
                || (own(patch, "subcategory") && !sameNames(String(patch.subcategory || "").split(","), current.subcategories));
            if (!changed) return { ...existing, ...patch, ...current };
            if (current.categoryAssignments.length > 1 || current.unresolvedSubcategories.length) throw new Error("Aggiorna il client: la classificazione di questa scheda non può essere modificata con il formato precedente.");
            const category = own(patch, "category") ? patch.category : (list(patch.categories)[0] || current.category);
            input = { category, categories: list(patch.categories).length ? patch.categories : (category ? [category] : []), subcategories: own(patch, "subcategories") ? patch.subcategories : (own(patch, "subcategory") ? String(patch.subcategory || "").split(",") : (equal(category, current.category) ? current.subcategories : [])) };
        }
        const fields = readClassification(input, options);
        for (const entry of fields.categoryAssignments) {
            const previous = current.categoryAssignments.find(old => equal(old.category, entry.category));
            if (!options.allowUnknownDefinitions && Array.isArray(options.categories) && !options.categories.some(name => equal(name, entry.category)) && !previous) throw new Error(`Categoria non esistente: ${entry.category}.`);
            const allowed = lookup(options.subcategoriesByCategory, entry.category);
            if (!options.allowUnknownDefinitions && Array.isArray(allowed) && entry.subcategories.some(name => !allowed.some(value => equal(value, name)) && !previous?.subcategories.some(value => equal(value, name)))) throw new Error(`Sottocategoria non compatibile con ${entry.category}.`);
        }
        return { ...existing, ...patch, ...fields, classificationSource: "manual" };
    }
    function signature(product, options = {}) {
        const fields = readClassification(product, options);
        const entries = fields.categoryAssignments.map(entry => ({ category: token(entry.category), categoryEn: entry.categoryEn,
            subcategories: entry.subcategories.map((name, i) => [token(name), entry.subcategoriesEn[i]]).sort((a, b) => a[0].localeCompare(b[0])) })).sort((a, b) => a.category.localeCompare(b.category));
        return JSON.stringify({ classificationVersion: 2, category: token(fields.category), categoryAssignments: entries,
            unresolvedSubcategories: fields.unresolvedSubcategories.map(token).sort(), classificationNeedsReview: fields.classificationNeedsReview, legacyClassification: fields.legacyClassification || null });
    }
    return { readClassification, projectClassification, updateClassification, signature,
        read: readClassification, apply: projectClassification, update: updateClassification };
});
