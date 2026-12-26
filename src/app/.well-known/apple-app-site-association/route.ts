/**
 * Autoriza a la app iOS a abrir los enlaces de invitación y de recuperar contraseña, y a usar las
 * contraseñas guardadas para esta web. Sin IOS_APP_ID (equipo.identificador) no existe.
 */
export const dynamic = 'force-dynamic'

export function GET() {
  const appId = process.env.IOS_APP_ID ?? ''
  if (!/^[A-Z0-9]{10}\.[A-Za-z0-9.-]+$/.test(appId)) return new Response('No encontrado', { status: 404 })
  return Response.json({
    applinks: {
      details: [{ appIDs: [appId], components: [{ '/': '/invitacion/*' }, { '/': '/auth/callback' }] }],
    },
    webcredentials: { apps: [appId] },
  })
}
