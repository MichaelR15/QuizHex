const fs=require('node:fs');function edit(f,changes){let s=fs.readFileSync(f,'utf8');for(const [a,b] of changes){if(s.includes(b))continue;if(!s.includes(a))throw Error('V37 refinement anchor '+f+' '+a.slice(0,100));s=s.replace(a,b)}fs.writeFileSync(f,s)}
edit('lib/conquest-v33.js',[["if(r.reach)delete r.reach[p.side];p.hint=null;p.question=","if(r.reach&&p.status==='claim'&&!r.players.some(x=>x!==p&&x.side===p.side&&x.status==='claim'))delete r.reach[p.side];p.hint=null;p.question="]]);
edit('public/worlds-v37.js',[
["viewBox:'-320 -205 640 410'","viewBox:'-330 -205 660 410'"],
["frame.classList.toggle('q37-environment-off',!decor);terrain.setAttribute","frame.classList.toggle('q37-environment-off',!decor);frame.querySelectorAll('.q37-decoration').forEach(g=>g.style.display=decor?'':'none');terrain.setAttribute"],
["const frame=frameBase(r);frame.classList.add('q37-map');","const frame=frameBase(r);frame.querySelector('svg[role=group]')?.classList.remove('q37-hide');frame.classList.add('q37-map');"],
["frame.hidden=true;const note=frame.parentNode?.querySelector('.q37-gl-note');","frame.hidden=true;frame.closest('.q37-map')?.querySelector('svg[role=group]')?.classList.remove('q37-hide');const note=frame.parentNode?.querySelector('.q37-gl-note');"],
["const svg=q33Svg('svg',{class:'q37-editor',viewBox:'-330 -205 660 410'","const svg=q33Svg('svg',{class:'q37-editor',viewBox:'-330 -205 660 410'"]
]);
edit('public/worlds-webgl.mjs',[
["edgeMat=new THREE.LineBasicMaterial({color:0x443461,transparent:true,opacity:.42});","edgeMat=new THREE.LineBasicMaterial({color:0x443461,transparent:true,opacity:.42}),legalMat=new THREE.LineBasicMaterial({color:0xffe39a});"],
["group.add(new THREE.LineSegments(edgeGeo,edgeMat));const env=","group.add(new THREE.LineSegments(edgeGeo,edgeMat));const legalEdge=new THREE.LineSegments(edgeGeo,legalMat);legalEdge.visible=false;group.add(legalEdge);const env="],
["{group,mesh,env,owner:t.owner,anim:0}","{group,mesh,env,legalEdge,owner:t.owner,anim:0}"],
["c.mesh.material.emissiveIntensity=allowed?.25:0;c.env.visible=decor","c.mesh.material.emissiveIntensity=allowed?.25:0;c.legalEdge.visible=allowed;c.env.visible=decor"],
["return {update,setDecor(v)","return {update,project(id){const c=cells.get(id);if(!c)return null;const v=c.group.localToWorld(new THREE.Vector3(0,.11,0)).project(camera),b=renderer.domElement.getBoundingClientRect();return {x:b.left+(v.x+1)*b.width/2,y:b.top+(1-v.y)*b.height/2}},setDecor(v)"],
["mountMat,edgeMat])o.dispose()","mountMat,edgeMat,legalMat])o.dispose()"]
]);
edit('test-worlds-browser-v37.mjs',[
["assert.deepEqual(errors,[]);console.log('V37 mobile","if(actual){await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));const coords=await page.evaluate(async st=>{const m=await import('/worlds-webgl.mjs'),f=document.createElement('div');f.style.cssText='position:fixed;inset:0;width:390px;height:600px;z-index:999999';document.body.append(f);const legal=st.tiles[Math.floor(st.tiles.length/2)].id,illegal=st.tiles[0].id;st.me.status='claim';st.legal=[legal];window.q37Hits=[];window.q37TestBoard=m.createBoard(f,st,{colors:['#378ce0','#e04b73','#26a779','#e8a43a'],neutral:'#b6a3d8',decor:false,reduce:true,onCapture:id=>window.q37Hits.push(id),onFallback:()=>{}});return {legal,ok:window.q37TestBoard.project(legal),bad:window.q37TestBoard.project(illegal)}},state);await page.mouse.click(coords.bad.x,coords.bad.y);assert.deepEqual(await page.evaluate(()=>window.q37Hits),[]);await page.mouse.click(coords.ok.x,coords.ok.y);assert.deepEqual(await page.evaluate(()=>window.q37Hits),[coords.legal]);await page.evaluate(()=>window.q37TestBoard.dispose());console.log('V37 WebGL real pointer raycast: legal hex accepted, illegal hex ignored')}assert.deepEqual(errors,[]);console.log('V37 mobile"]
]);
edit('lib/support.js',[["VERSION='36.0.0'","VERSION='37.0.0'"]]);edit('public/support-v35.js',[["VERSION='36.0.0'","VERSION='37.0.0'"],["'QuizHex V36'","'QuizHex V37'"]]);
console.log('V37 final refinements: 3D legal borders, real raycast test, terrain toggle and accessible fallback, team airlift lifetime, version label');