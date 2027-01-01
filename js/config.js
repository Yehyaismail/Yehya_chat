window.APP_CONFIG = {
  app: {
    defaultLocale: "ar",
    defaultTheme: "light"
  },
  supabase: {
    url: "https://zyhpnzexntvtaltwxxnv.supabase.co",
    key: "sb_publishable_8ViCn7uSIIiHReVbXALxGw_M11RLI2Q"
  },
  cloudinary: {
    cloudName: "nvthoael",
    uploadPreset: "chat_unsigned"
  }
};
// عميل Supabase واحد لكل الوحدات: جلسة واتصال Realtime واحد بدل 18 عميلاً متنافساً
if (window.supabase && !window.ChatProSB) {
  window.ChatProSB = window.supabase.createClient(window.APP_CONFIG.supabase.url, window.APP_CONFIG.supabase.key);
}
