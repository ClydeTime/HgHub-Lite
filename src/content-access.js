export const needsConsent=entry=>entry?.meta?.mature===true&&entry.matureConsent!==true;
export const canBrowse=entry=>!!entry&&entry.status==='ready'&&!needsConsent(entry);
export function assertConsent(entry){if(needsConsent(entry))throw Error('此内容源已隐藏；请在插件页单独开启成人内容开关并确认。');}
