// Quien abra el enlace de baja en el navegador llega a la página que lo confirma.
export default defineEventHandler((event) => {
  const token = String(getQuery(event).token ?? '')
  return sendRedirect(event, /^[0-9a-f-]{36}$/i.test(token) ? `/opinar/${token}?baja=1` : '/tienda-de-patrones', 302)
})
