import fs from 'node:fs';
import { pack } from 'gltfpack';

// Let Node drain the WASM runtime before closing Windows worker handles.
await pack(process.argv.slice(2), {read: path=>fs.readFileSync(path),write:(path,data)=>fs.writeFileSync(path,data)});
