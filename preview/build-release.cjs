// Run from any directory: node preview/build-release.cjs
const fs=require('node:fs'),path=require('node:path');
const dir=__dirname;
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const out=html.replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g,(_,name)=>'<script>\n'+fs.readFileSync(path.join(dir,name),'utf8').replace(/<\/script/gi,'<\\/script')+'\n</script>');
fs.writeFileSync(path.join(dir,'release.html'),out);
