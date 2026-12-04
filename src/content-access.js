export const needsConsent=(entry,enabled=false)=>entry?.meta?.mature===true&&enabled!==true;
export const canBrowse=(entry,enabled=false)=>!!entry&&entry.status==='ready'&&entry.meta?.kind!=='resolver'&&!needsConsent(entry,enabled);
export function assertConsent(entry,enabled=false){if(needsConsent(entry,enabled))throw Error('此内容源已隐藏；请在插件页开启统一的成人内容开关并确认。');}
