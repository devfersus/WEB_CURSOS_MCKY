# Instrucciones de protección de video — Para el backend

> Este documento detalla las configuraciones que **solo el backend/infraestructura puede hacer**.
> El frontend ya tiene implementadas las protecciones que dependen del navegador.

---

## 1. Cloudflare Stream — Signed URLs (CRÍTICO)

Actualmente el frontend recibe la URL del iframe directamente desde la API (`leccion.video`).
Esto permite que cualquier persona que inspeccione el token en el navegador comparta esa URL y otros la usen.

### Qué hacer

**Paso 1:** En el Dashboard de Cloudflare Stream → Settings → activa **"Require Signed URLs"** para todos los videos.
Una vez activado, las URLs sin firma devuelven `403 Forbidden`.

**Paso 2:** Crear un nuevo endpoint en el backend:

```
GET /api/alumno/lecciones/{idLeccion}/video-token
Authorization: Bearer <JWT del alumno>

Response 200:
{
  "signedUrl": "https://iframe.videodelivery.net/{videoId}?token=eyJ..."
}

Response 403: si el alumno no tiene acceso a esa lección
Response 404: si la lección no existe
```

**Paso 3:** El token firmado se genera así (ejemplo en C# con la librería JWT):

```csharp
// Parámetros del token
var clavePrivada = "<tu_clave_privada_de_cloudflare>"; // RSA PEM desde Cloudflare Dashboard
var videoId      = leccion.CloudflareVideoId;
var keyId        = "<tu_key_id_de_cloudflare>";

var ahora     = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
var expiracion = ahora + (15 * 60); // válido 15 minutos

var payload = new Dictionary<string, object>
{
    { "sub",  videoId },
    { "kid",  keyId },
    { "exp",  expiracion },
    { "nbf",  ahora },
    // Opcional: restringir a la IP del alumno
    // { "accessRules", new[] { new { type = "ip.src", action = "allow", ip = alumnoIp } } }
};

var token = JWT.Encode(payload, clavePrivada, JwtHashAlgorithm.RS256);
var signedUrl = $"https://iframe.videodelivery.net/{videoId}?token={token}";
```

**Paso 4:** El frontend reemplaza `leccion.video` (URL fija) por una llamada a este endpoint justo antes de abrir el reproductor. El token dura 15 min, así que si alguien copia la URL ya expiró.

---

## 2. Cloudflare Stream — Allowed Origins

En el Dashboard de Cloudflare Stream → Settings → **"Allowed Origins"**:

```
https://tudominio.com
https://www.tudominio.com
```

Esto bloquea que alguien embeba el iframe en otra web. Sin esta configuración, cualquiera puede poner el iframe en su propio sitio.

**No agregar `localhost`** en producción. Para desarrollo puedes usar un dominio de prueba o desactivarlo temporalmente.

---

## 3. Restricción por alumno en el endpoint de video

Antes de generar el token firmado, el backend debe verificar:

```
1. El alumno (del JWT) tiene el curso comprado/activo
2. La lección pertenece al curso
3. La sección que contiene la lección está incluida en el acceso del alumno
4. La fecha de acceso (finAcceso) no ha expirado
```

Si alguna condición falla → `403 Forbidden`.

Este es el control más importante: aunque alguien tenga el `idLeccion`, no puede obtener una URL firmada si no pagó.

---

## 4. HTTP Headers de seguridad en producción (nginx / ASP.NET)

Agregar estos headers en la configuración del servidor web de producción.

### Para nginx:

```nginx
server {
    # ... tu configuración actual ...

    add_header X-Content-Type-Options    "nosniff"                              always;
    add_header X-Frame-Options           "SAMEORIGIN"                           always;
    add_header Referrer-Policy           "strict-origin-when-cross-origin"      always;
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains"  always;
    add_header Permissions-Policy        "camera=(), microphone=(), geolocation=()" always;

    # Content Security Policy completo para producción:
    add_header Content-Security-Policy "
        default-src 'self';
        script-src 'self' https://embed.cloudflarestream.com;
        style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
        font-src 'self' https://fonts.gstatic.com;
        img-src 'self' data: https: blob:;
        frame-src https://iframe.videodelivery.net https://embed.cloudflarestream.com;
        media-src https://videodelivery.net https://*.cloudflarestream.com blob:;
        connect-src 'self' https://tudominio.com;
        worker-src blob:;
        object-src 'none';
        base-uri 'self';
        form-action 'self';
    " always;
}
```

### Para ASP.NET Core (middleware):

```csharp
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"]    = "nosniff";
    context.Response.Headers["X-Frame-Options"]           = "SAMEORIGIN";
    context.Response.Headers["Referrer-Policy"]           = "strict-origin-when-cross-origin";
    context.Response.Headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains";
    context.Response.Headers["Permissions-Policy"]        = "camera=(), microphone=(), geolocation=()";
    context.Response.Headers["Content-Security-Policy"]   =
        "default-src 'self'; " +
        "script-src 'self' https://embed.cloudflarestream.com; " +
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "img-src 'self' data: https: blob:; " +
        "frame-src https://iframe.videodelivery.net https://embed.cloudflarestream.com; " +
        "media-src https://videodelivery.net https://*.cloudflarestream.com blob:; " +
        "connect-src 'self'; " +
        "worker-src blob:; " +
        "object-src 'none'; " +
        "base-uri 'self';";
    await next();
});
```

---

## 5. Tokens JWT de corta duración para la sesión

Actualmente si alguien roba el token del `localStorage` puede usarlo indefinidamente.

### Recomendación

- **Access Token:** válido 15–30 minutos
- **Refresh Token:** válido 7–30 días, almacenado en una cookie `HttpOnly; Secure; SameSite=Strict`

```
POST /api/auth/refresh
Cookie: refreshToken=<token>

Response:
{ "token": "<nuevo_access_token>", "permisoId": "..." }
```

El frontend llama a este endpoint automáticamente cuando el access token expira (el interceptor de Axios puede detectar el 401 y hacer el refresh).

La cookie `HttpOnly` hace que JavaScript **nunca pueda leer** el refresh token, protegiéndolo contra XSS.

---

## 6. Rate limiting en endpoints sensibles

Limitar cuántas veces se puede pedir un video-token para evitar abuso:

```
GET /api/alumno/lecciones/{id}/video-token → máximo 10 requests por minuto por alumno
POST /api/auth/login                        → máximo 5 intentos por minuto por IP
POST /api/auth/refresh                      → máximo 20 requests por minuto por usuario
```

Con ASP.NET Core 8+:
```csharp
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("video-token", config =>
    {
        config.PermitLimit = 10;
        config.Window = TimeSpan.FromMinutes(1);
        config.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        config.QueueLimit = 2;
    });
});
```

---

## Resumen de prioridades

| # | Acción | Impacto | Dificultad |
|---|--------|---------|------------|
| 1 | Signed URLs en Cloudflare Stream | Bloquea descarga directa del video | Media |
| 2 | Verificar acceso antes de generar token | Control real de quien ve qué | Baja |
| 3 | Allowed Origins en Cloudflare | Bloquea embeds externos | Muy baja |
| 4 | HTTP Headers de seguridad | Protege contra XSS, clickjacking | Baja |
| 5 | Refresh Token con HttpOnly cookie | Protege la sesión contra XSS | Media |
| 6 | Rate limiting | Evita abuso de endpoints | Baja |
