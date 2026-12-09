// Rapier (WASM) loader. Importers get an initialised module.
import RAPIER from 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.12.0/+esm';

await RAPIER.init();
export default RAPIER;
