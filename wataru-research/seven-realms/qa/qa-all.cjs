const {execFileSync}=require('child_process')
function run(...args){execFileSync(process.execPath,args,{cwd:__dirname,stdio:'inherit'})}
run('../tools/build.cjs','--test')
for(const s of ['qa-walk.cjs','qa-roads.cjs','qa-guard.cjs','qa-field.cjs','qa-trial.cjs','qa-doors.cjs','qa-interior.cjs','qa-secrets.cjs','qa-depths.cjs','qa-save.cjs','qa-scenery.cjs','qa-systems.cjs'])run(s)


