// Construct can give media a different runtime path from the file's bare name.
// Use the runtime file list, and let its asset manager read preview-only files.
export function createConstructAssetResolver(assets, makeObjectURL = blob => URL.createObjectURL(blob)) {
  const pending = new Map();
  return name => {
    if (!pending.has(name)) {
      const request = (async () => {
        const entries = assets.projectFileList || [];
        const matches = entries.filter(entry => entry.name.replaceAll('\\', '/').split('/').pop().toLowerCase() === name.toLowerCase());
        if (matches.length > 1) throw new Error(`Projede aynı adlı birden fazla dosya var: ${name}`);
        const path = matches[0]?.name || name;
        if (/\.mp4$/i.test(name)) {
          // Blob playback does not rely on the preview server supporting video
          // byte-range requests or assigning an MP4 MIME type to virtual files.
          const blob = await assets.fetchBlob(path);
          if (!blob.size) throw new Error(`Video dosyası boş: ${name}`);
          return makeObjectURL(new Blob([blob], { type: 'video/mp4' }));
        }
        return assets.getProjectFileUrl(path);
      })();
      pending.set(name, request);
      request.catch(() => pending.delete(name));
    }
    return pending.get(name);
  };
}
