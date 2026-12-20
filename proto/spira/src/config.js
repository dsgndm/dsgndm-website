// Conexión con el servidor (Supabase). Vacío = modo prototipo: todo se guarda en el navegador.
// La clave publicable («anon») es pública por diseño (va en el navegador); lo que protege los datos son las reglas
// de la base de datos (supabase/esquema.sql). La clave de servicio NUNCA va aquí: solo en Vercel.
export const SERVIDOR = {
  supabaseUrl: '', // proyecto «spira» (Supabase, región Europa)
  supabaseAnonKey: '', // Settings → API Keys → Publishable key
  endpointSolicitud: '/api/solicitud',
};
