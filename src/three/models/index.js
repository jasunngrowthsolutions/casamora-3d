// One file per model, one download per model. "file--variant" passes the variant to the file.
const I = import.meta.glob(['./*.js', '!./index.js']);
export async function model(key) { const [f, v] = key.split('--'); const q = await I[`./${f}.js`](); return () => q.default(v); }
