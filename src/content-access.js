export const needsConsent=(entry,enabled=false)=>entry?.meta?.mature===true&&enabled!==true;
export const canBrowse=(entry,enabled=false)=>!!entry&&entry.status==='ready'&&entry.meta?.kind!=='resolver'&&!needsConsent(entry,enabled);
export function assertConsent(entry,enabled=false){if(needsConsent(entry,enabled))throw Error('此内容源已隐藏，请在「我的」中开启成人控制并确认。');}
