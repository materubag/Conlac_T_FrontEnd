# Debian con Docker: entrada pública en 3079

El **backend (Spring Boot)** es el dueño de cuentas, pedidos, stock, catálogo, contenido editable e imágenes; Next.js solo sirve las pantallas y reenvía las peticiones del navegador al backend por la red interna. El backend envía todos los correos.

Consulta [Pedidos, stock e imágenes](PEDIDOS.md) para la operación de estas funciones.

## Qué se aloja

| Servicio | Puerto interno | Datos |
| --- | --- | --- |
| Next.js | 3000 | Sin base de datos propia |
| Spring Boot / Java 25 | 8080 | PostgreSQL, Gmail API o SMTP y Storage/JWT/login del proyecto Supabase |
| PostgreSQL 16 | 5432 | Volumen `postgres-data` |
| Nginx de entrada | 80 | Se publica como **3079** en Debian |

El túnel existente sigue enviando tráfico al puerto **3079** del servidor. No configurar 3000/8080 como destinos nuevos ni exponer PostgreSQL. Si cloudflared corre en un contenedor con su propia red, su `localhost` no es Debian: conservar el mecanismo actual de acceso al host usando la dirección del servidor y 3079.

Rutas públicas:

- `https://TU_DOMINIO/` → Next.
- `https://TU_DOMINIO/api/...` → Next, que solo reenvía una lista cerrada de rutas al backend (auth, pedidos, banco, imágenes y administración).
- `/backend/api/...` → lecturas públicas del backend (productos, asociaciones, recetas, etc.). Nginx bloquea ahí `auth`, `admin`, `orders`, `pedidos` y `media`: el navegador debe usar siempre `/api/...` de Next.
- Actuator no se publica por este proxy.

Solo se publica el puerto 3079; los otros tres servicios se comunican por la red privada de Compose (`172.28.0.0/24`; Next tiene la IP fija `172.28.0.10`, que el backend usa como único proxy de confianza para conocer la IP real del visitante en el límite de intentos de acceso). `BIND_IP=0.0.0.0` permite el acceso del túnel mediante la IP de Debian. Si tu cloudflared usa red de host y llega por loopback, puedes limitarlo a `127.0.0.1`. Si 3079 queda accesible fuera del túnel, restringir ese acceso con la política de red apropiada para tu servidor.

## 1. Publicar primero los cambios desde tu equipo de desarrollo

El 16/11, la referencia local de `origin/develop` del frontend era `ad87178`, con cinco commits locales por delante. Deben estar publicados para que el clon de Debian los reciba. Estos archivos de despliegue también deben subirse; no subir `.env`, datos ni respaldos.

Desde `Conlac_T_FrontEnd`, en tu equipo:

```powershell
git status
git add .dockerignore deploy/debian
git commit -m "Prepara despliegue Docker en Debian"
git push origin develop
```

No es necesario instalar Node, Java o Maven en Debian: los Dockerfiles construyen y ejecutan las aplicaciones. Sí necesitas Compose disponible mediante `docker compose`.

## 2. Clonar en Debian — primera instalación

```bash
docker compose version
sudo install -d -o "$(id -u)" -g "$(id -g)" /opt/docker/conlact
cd /opt/docker/conlact

git clone --branch develop --single-branch https://github.com/materubag/Conlac_T_FrontEnd.git
git clone --branch develop --single-branch https://github.com/ManuelNKI/conlact-backend.git

cd Conlac_T_FrontEnd/deploy/debian
cp .env.example .env
chmod 600 .env
nano .env
```

Si ya existen esos clones o `.env`, reutilizarlos; no ejecutar de nuevo el paso de creación del archivo de secretos. Git puede pedir autenticación si el repositorio es privado. No poner tokens dentro de la URL del clon.

## 3. Completar `.env`

Obligatorio reemplazar los ejemplos:

- `APP_ORIGIN`: tu URL pública HTTPS existente, **sin barra final y sin :3079** cuando Cloudflare sirve el dominio por HTTPS normal. Ejemplo de forma: `https://conlact.midominio.com`.
- `FRONT_PORT=3079` y número real de WhatsApp.
- `POSTGRES_PASSWORD`: contraseña nueva y larga. Puedes generarla con `openssl rand -hex 32` y pegarla entre comillas simples.
- Proyecto, anon key y **service role key nueva** de Supabase. El backend las usa para el login, los JWT y el Storage de fotos. Con clave pública JWT vacía, intenta resolver JWKS del proyecto al iniciar. Si no es resoluble, pedir al equipo la clave pública válida; no usar un secreto JWT de demostración para esconder el error.
- Para habilitar Gmail API, completa `MAIL_FROM`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` y `GMAIL_REFRESH_TOKEN`, y fija `MAIL_ENABLED=true`. `MAIL_PROVIDER=gmail` es el valor predeterminado. Consulta `docs/BE24_CORREO.md` en el backend para obtener el token. `MAIL_ADMIN_RECIPIENT` se puede omitir cuando ese buzón es el mismo que `MAIL_FROM`.
- `COOKIE_SECURE=true` (por defecto): la cookie de sesión solo viaja por HTTPS.
- La cuenta administradora no se crea con variables de entorno: debe existir en Supabase Auth y en la tabla `profiles` con rol `admin`.

Para conservar una instalación existente de SMTP, fija `MAIL_PROVIDER=smtp` antes de actualizar y conserva las variables `SMTP_*`. En 587 se usan STARTTLS y autenticación. En 465 usa `SMTP_SSL_ENABLED=true` y `SMTP_STARTTLS_ENABLED=false`. Guarda las credenciales del correo en el `.env` privado de Compose y rota las que se hayan compartido en chats o respaldos del código.

Comprobar que no quedaron marcadores sin editar:

```bash
grep -nE 'CAMBIAR|TU_PROYECTO|tu-dominio\.example|example\.com' .env
```

Ese comando solo se debe usar antes de sustituir los marcadores; evita compartir su salida si agregaste información privada en esas líneas. Las comillas simples en `.env` ayudan a conservar `$` y otros caracteres de las contraseñas.

## 4. Construir y arrancar

```bash
docker compose config --quiet
docker compose build
docker compose up -d --wait --wait-timeout 300
docker compose ps
```

El primer build descarga dependencias Node y Maven e imágenes; puede tardar varios minutos y necesita memoria/disco suficientes. No es una garantía de despliegue en cinco minutos.

El PostgreSQL de esta configuración es **una base nueva local en Debian**, no la BD remota de Supabase. En su primer arranque ejecuta `docker/init/00..06` del backend y las migraciones `20261115_email_outbox_and_profiles`, `20261201_order_idempotency` y `20261201_commerce_settings_and_media`. Los scripts de inicialización no se vuelven a aplicar al reiniciar un volumen existente: si ya hay datos, aplica solo las migraciones nuevas (sección 6).

La compatibilidad SQL `auth`/`storage` de esos scripts no instala Supabase Auth ni Storage HTTP. Las fotos públicas guardadas como URLs de Supabase necesitan que el proyecto/buckets remotos sigan disponibles. El inventario de esta base nueva tampoco importa automáticamente el inventario de la BD remota.

## 5. Verificar sin crear datos

Desde esta misma carpeta:

```bash
curl -fsS http://127.0.0.1:3079/healthz
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3079/
curl -fsS http://127.0.0.1:3079/backend/api/products
docker compose exec -T backend curl -fsS http://127.0.0.1:8080/actuator/health
docker compose logs --tail=100 postgres backend frontend proxy
```

Prueba también el dominio público con HTTPS; cookies de gestión en producción son Secure y no funcionan de la misma manera entrando por HTTP a la IP. Probar login, recuperación de contraseña, correo nuevo, una compra controlada y su seguimiento. Verifica por separado el envío de correos, la consistencia de stock y la integración de las pantallas.

Si aparece 502, verificar primero `docker compose ps` y logs de backend/frontend. No publiques Actuator completo para resolverlo; usa el comando interno anterior. No compartas logs que incluyan secretos o datos de compradores.

## 6. Aplicar migraciones nuevas en un volumen existente

Un volumen nuevo aplica todo automáticamente. Si el volumen ya existe, ejecuta solo las migraciones nuevas del backend (son idempotentes), antes de recrear los servicios:

```bash
for f in 20261201_order_idempotency.sql 20261201_commerce_settings_and_media.sql; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < ../../../conlact-backend/supabase/migrations/$f
done
```

## 7. Respaldos

Respalda PostgreSQL antes de actualizar.

```bash
umask 077
mkdir -p backups
stamp=$(date +%Y%m%d-%H%M%S)
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "backups/postgres-$stamp.dump"
```

## 8. Actualizaciones

Hacer backup antes. Luego:

```bash
cd /opt/docker/conlact/Conlac_T_FrontEnd
git pull --ff-only origin develop
cd ../conlact-backend
git pull --ff-only origin develop
cd ../Conlac_T_FrontEnd/deploy/debian

# Revisar y aplicar las migraciones NUEVAS acordadas con backend.
docker compose config --quiet
docker compose build
docker compose up -d --wait --wait-timeout 300
docker compose ps
```

Si cambias el dominio o la URL pública de API, reconstruir frontend: `NEXT_PUBLIC_*` se incrusta en el build. Para aplicar cambios de correo en `.env`, ejecuta `docker compose up -d` para recrear los servicios afectados con las variables nuevas.

No ejecutar `docker compose down -v`, `docker volume prune` ni borrar volúmenes para arreglar un despliegue: perderías datos. `docker compose down` sin `-v` conserva volúmenes, aunque interrumpe el servicio; las actualizaciones normales usan `up -d`.

## Límites actuales que alojar contenedores no corrige

Esta configuración pone las dependencias necesarias a disposición del código actual. No convierte automáticamente el proyecto en un MVP terminado:

- Los pedidos usan el catálogo y el stock del backend, sin precios confiados al navegador.
- No hay pasarela de pagos: las transferencias se verifican manualmente. Configurar la cuenta real desde Gestión de pedidos; el checkout muestra una advertencia mientras conserve los datos de ejemplo. Probar el flujo operativo y los correos en el servidor antes de recibir pagos.
- El Compose no es una migración de un PostgreSQL existente, no instala Supabase completo y no provisiona buckets remotos. Las fotos de producto se guardan en el bucket de Supabase configurado, que debe existir.
- Los datos que existían en el esquema `conlact_frontend` (cuentas, contenido, pedidos) no se migran automáticamente a las tablas del backend.

El Compose se valida con `docker compose --env-file .env.example config --quiet`. La ejecución, el build, la entrega de correos, DNS y las migraciones deben comprobarse en Debian con los valores del entorno.
