const {app,BrowserWindow,protocol,net,ipcMain,dialog,nativeTheme,screen,shell}=require('electron');
const path=require('node:path');const fs=require('node:fs/promises');const fsSync=require('node:fs');const {pathToFileURL}=require('node:url');
// Keep the existing profile when the product name changes, including PDFs and preferences.
app.setPath('userData',path.join(app.getPath('appData'),'PDF Studio'));
// Window chrome. Colours mirror --surface-1 / --text-1 in src/app/tokens.css; the height mirrors --titlebar-height.
const TITLE_BAR_HEIGHT=36;const MIN_WIDTH=900;const MIN_HEIGHT=600;const DEFAULT_BOUNDS={width:1280,height:900};
const windowChrome={light:{color:'#f3f3f3',symbolColor:'#1b1b1b'},dark:{color:'#202020',symbolColor:'#f3f3f3'}};
const THEMES=['system','light','dark'];
const chrome=()=>nativeTheme.shouldUseDarkColors?windowChrome.dark:windowChrome.light;
// Last window placement and theme choice, kept beside the other user data.
const statePath=()=>path.join(app.getPath('userData'),'window-state.json');
function readState(){try{const value=JSON.parse(fsSync.readFileSync(statePath(),'utf8'));return value&&typeof value==='object'?value:{}}catch{return {}}}
function writeState(state){try{fsSync.writeFileSync(statePath(),JSON.stringify(state))}catch{/* Placement is a convenience; never block the app on it. */}}
// On scaled displays (125%, 150%…) Electron rounds a window up to whole device pixels and reports the larger size back,
// so restoring the reported bounds unchanged makes the window grow by a few pixels on every launch. Snapping each value
// down to the nearest one that is a whole number of device pixels makes save → restore a fixed point.
const SNAP_SEARCH=16;
function snap(value,scale){for(let candidate=Math.round(value);candidate>value-SNAP_SEARCH;candidate--){const physical=candidate*scale;if(Math.abs(physical-Math.round(physical))<1e-6)return candidate}return Math.round(value)}
/** Clamp saved bounds to a display that still exists so the window can never open off-screen. */
function restoredBounds(saved){if(!saved||![saved.x,saved.y,saved.width,saved.height].every(Number.isFinite))return DEFAULT_BOUNDS;const display=screen.getDisplayMatching(saved);const area=display.workArea;const scale=display.scaleFactor;const width=Math.min(Math.max(saved.width,MIN_WIDTH),area.width);const height=Math.min(Math.max(saved.height,MIN_HEIGHT),area.height);const x=Math.min(Math.max(saved.x,area.x),area.x+area.width-width);const y=Math.min(Math.max(saved.y,area.y),area.y+area.height-height);return {width:snap(width,scale),height:snap(height,scale),x:snap(x,scale),y:snap(y,scale)}}
protocol.registerSchemesAsPrivileged([{scheme:'studio',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
let mainWindow;let rendererReady=false;let delivering=false;const pendingFiles=[];
function enqueueFiles(argv,cwd=process.cwd()){for(const argument of argv){if(argument.startsWith('-')||path.extname(argument).toLowerCase()!=='.pdf')continue;const file=path.resolve(cwd,argument);if(!pendingFiles.includes(file))pendingFiles.push(file)}void deliverFiles()}
async function deliverFiles(){if(delivering||!rendererReady||!mainWindow||mainWindow.isDestroyed())return;delivering=true;try{while(pendingFiles.length&&rendererReady){const file=pendingFiles.shift();try{const stat=await fs.stat(file);if(!stat.isFile())continue;const bytes=new Uint8Array(await fs.readFile(file));mainWindow.webContents.send('external-pdf',{name:path.basename(file),bytes})}catch{mainWindow.webContents.send('external-pdf',{error:'PDF dosyasi okunamadi: '+path.basename(file)})}}}finally{delivering=false}}
if(!app.requestSingleInstanceLock()){app.quit()}else{
enqueueFiles(process.argv.slice(app.isPackaged?1:2));
app.on('second-instance',(_event,argv,cwd)=>{enqueueFiles(argv.slice(app.isPackaged?1:2),cwd);if(mainWindow){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus()}});
app.whenReady().then(()=>{
 app.setAppUserModelId('com.pdfstudio.desktop');
 protocol.handle('studio',async request=>{try{const root=path.resolve(__dirname,'../out');const url=new URL(request.url);if(url.host!=='app')return new Response('',{status:403});const relative=decodeURIComponent(url.pathname);const target=path.resolve(root,'.'+relative);if(!target.startsWith(root+path.sep)&&target!==root)return new Response('',{status:403});const file=relative==='/'?path.join(root,'index.html'):target;const types={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};const bytes=await fs.readFile(file);return new Response(bytes,{headers:{'Content-Type':types[path.extname(file)]||'application/octet-stream'}})}catch{return new Response('Not found',{status:404})}});

 const state=readState();if(THEMES.includes(state.theme))nativeTheme.themeSource=state.theme;
 const window=new BrowserWindow({...restoredBounds(state.bounds),minWidth:MIN_WIDTH,minHeight:MIN_HEIGHT,show:false,title:'Varaq PDF',icon:path.join(__dirname,'../assets/app.ico'),backgroundColor:chrome().color,titleBarStyle:'hidden',titleBarOverlay:{...chrome(),height:TITLE_BAR_HEIGHT},webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});mainWindow=window;
 // Show only once the first frame is painted, so there is no white flash on launch.
 const reveal=()=>{if(window.isDestroyed()||window.isVisible())return;if(state.maximized)window.maximize();window.show()};window.once('ready-to-show',reveal);window.webContents.once('did-fail-load',reveal);
 let stateTimer;const rememberBounds=()=>{clearTimeout(stateTimer);stateTimer=setTimeout(()=>{if(window.isDestroyed())return;state.bounds=window.getNormalBounds();state.maximized=window.isMaximized();writeState(state)},400)};window.on('resize',rememberBounds);window.on('move',rememberBounds);
 window.on('close',()=>{clearTimeout(stateTimer);state.bounds=window.getNormalBounds();state.maximized=window.isMaximized();writeState(state)});
 nativeTheme.on('updated',()=>{if(window.isDestroyed())return;window.setBackgroundColor(chrome().color);window.setTitleBarOverlay?.({...chrome(),height:TITLE_BAR_HEIGHT})});
 ipcMain.on('set-theme',(event,theme)=>{if(event.sender!==window.webContents||!THEMES.includes(theme))return;nativeTheme.themeSource=theme;state.theme=theme;writeState(state)});
 window.webContents.on('did-start-loading',()=>{rendererReady=false});window.setMenuBarVisibility(false);window.webContents.setWindowOpenHandler(({url})=>{if(url==='https://osmancelik.tr/'||url==='https://osmancelik.tr')void shell.openExternal(url);return {action:'deny'}});window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('studio://app/'))event.preventDefault()});window.loadURL('studio://app/');
 ipcMain.on('renderer-ready',event=>{if(event.sender!==window.webContents)return;rendererReady=true;void deliverFiles()});
 let allowClose=false;let closePending=false;window.on('close',event=>{if(allowClose)return;event.preventDefault();if(closePending)return;closePending=true;window.webContents.send('close-requested')});ipcMain.on('finish-close',(event,success)=>{if(event.sender!==window.webContents)return;closePending=false;if(success){allowClose=true;window.close()}});
 ipcMain.handle('open-pdfs',async(event,multiple)=>{if(event.sender!==window.webContents)throw new Error('Invalid request');const result=await dialog.showOpenDialog(window,{filters:[{name:'PDF',extensions:['pdf']}],properties:multiple?['openFile','multiSelections']:['openFile']});if(result.canceled)return [];return Promise.all(result.filePaths.map(async file=>({name:path.basename(file),bytes:new Uint8Array(await fs.readFile(file))}))) });
 ipcMain.handle('print-pdf',async(event,bytes)=>{if(event.sender!==window.webContents||!(bytes instanceof Uint8Array))throw new Error('Invalid request');const directory=await fs.mkdtemp(path.join(app.getPath('temp'),'pdf-studio-print-'));const file=path.join(directory,'document.pdf');const printWindow=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});try{await fs.writeFile(file,Buffer.from(bytes));await printWindow.loadURL(pathToFileURL(file).href);printWindow.show();return await new Promise(resolve=>printWindow.webContents.print({silent:false,printBackground:true},success=>resolve(success)))}finally{printWindow.destroy();await fs.rm(directory,{recursive:true,force:true})}});
 ipcMain.handle('save-file' ,async(event,{name,bytes})=>{if(event.sender!==window.webContents||typeof name!=='string'||!(bytes instanceof Uint8Array))throw new Error('Invalid request');const result=await dialog.showSaveDialog(window,{defaultPath:path.basename(name)});if(result.canceled)return false;await fs.writeFile(result.filePath,Buffer.from(bytes));return true});
});
app.on('window-all-closed',()=>app.quit());

}
