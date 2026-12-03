// Deployment smoke check using only temporary fixtures in conlact-local.
// Does not create remote identities, send mail or change real passwords.
import assert from 'node:assert/strict';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const local = fileURLToPath(new URL('.', import.meta.url));
const args = ['compose','--env-file',local+'.env','-p','conlact-local','-f',local+'../debian/compose.yaml','-f',local+'override.yaml'];
const sql = query => {
  const result = spawnSync('docker',[...args,'exec','-T','postgres','psql','-v','ON_ERROR_STOP=1','-U','conlact','-d','conlact_local','-At'],{input:query,encoding:'utf8',windowsHide:true});
  if (result.status !== 0) throw Error('Fallo en una operacion de fixture local.');
  return result.stdout.trim();
};
const base = 'http://localhost:3079';
const profileId=randomUUID(), token=randomBytes(32).toString('hex');
const tokenHash=createHash('sha256').update(token).digest('hex');
let orderId, imageId;
async function request(path, {method='GET',body,auth=false,headers={}}={}) {
  const response=await fetch(base+path,{method,headers:{Origin:base,...(body?{'Content-Type':'application/json'}:{}),...(auth?{Cookie:'conlact_session='+token}:{}),...headers},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000)});
  const text=await response.text();
  let data;try{data=JSON.parse(text)}catch{data=text}
  return {response,data};
}
try {
  assert.equal((await fetch(base+'/healthz')).status,200);
  for(const path of ['/','/tienda','/recetas','/login','/seguimiento','/administracion/pedidos']) assert.equal((await fetch(base+path)).status,200,path);
  const products=await request('/backend/api/products');assert.equal(products.response.status,200);assert.ok(products.data.length>0);
  const product=products.data.find(p=>p.presentaciones?.some(v=>v.stock>0));assert.ok(product,'No hay una variante con stock para probar');
  const variant=product.presentaciones.find(v=>v.stock>0);const originalStock=Number(variant.stock);
  assert.equal((await request('/api/auth/session')).data.session,null);
  assert.equal((await request('/api/admin/pedidos')).response.status,401);
  assert.equal((await request('/api/pedidos/1')).response.status,404);
  assert.equal((await request('/backend/api/orders/track/1')).response.status,404);
  assert.equal((await request('/api/auth/login',{method:'POST',body:{email:'qa-nonexistent@example.invalid',password:'NotARealPassword123!'},headers:{Origin:'https://attacker.invalid'}})).response.status,403);
  sql(`BEGIN; INSERT INTO profiles(id,full_name,email,role,is_active) VALUES ('${profileId}','Prueba local temporal','qa-local@example.invalid','admin',true); INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES ('${tokenHash}','${profileId}',now()+interval '10 minutes'); COMMIT;`);
  assert.equal((await request('/api/auth/session',{auth:true})).data.session.profile.id,profileId);
  assert.equal((await request('/api/admin/usuarios',{auth:true})).response.status,200);
  assert.equal((await request('/api/admin/pedidos',{auth:true})).response.status,200);
  assert.equal((await request('/api/pedidos/banco')).data.banco,'Banco Pichincha');
  const payload={cliente:{nombre:'Prueba local sin correo',cedula_ruc:'1801234567',telefono:'0991234567'},metodo_entrega:'pickup',metodo_pago:'transferencia',items:[{producto_id:product.id,variante_id:variant.id,cantidad:1,precio_unitario:Number(variant.precio)}]};
  const key=randomUUID();
  const created=await request('/api/pedidos',{method:'POST',body:payload,headers:{'Idempotency-Key':key}});assert.equal(created.response.status,201,JSON.stringify(created.data));orderId=created.data.id;
  const repeat=await request('/api/pedidos',{method:'POST',body:payload,headers:{'Idempotency-Key':key}});assert.equal(repeat.data.id,orderId);
  const stock=async()=>Number((await request('/backend/api/products')).data.find(p=>p.id===product.id).presentaciones.find(v=>v.id===variant.id).stock);
  assert.equal(await stock(),originalStock-1);
  assert.equal((await request('/api/pedidos/'+orderId)).data.id,orderId);
  assert.equal((await request('/api/admin/pedidos/'+orderId,{auth:true})).data.order.id,orderId);
  const changed=await request('/api/admin/pedidos/'+orderId,{method:'PATCH',auth:true,body:{estado:'cancelled',estado_anterior:'pending',nota:'Fin de prueba de despliegue local'}});assert.equal(changed.response.status,200,JSON.stringify(changed.data));assert.equal(await stock(),originalStock);
  const png=Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jJvUAAAAASUVORK5CYII=','base64'),randomBytes(32)]);
  const uploaded=await request('/api/admin/media',{method:'POST',auth:true,body:{data_url:'data:image/png;base64,'+png.toString('base64')}});assert.equal(uploaded.response.status,201,JSON.stringify(uploaded.data));imageId=uploaded.data.url.split('/').at(-1);
  const read=await fetch(base+uploaded.data.url);assert.equal(read.status,200);assert.match(read.headers.get('cache-control'),/immutable/);
  assert.equal((await fetch(base+uploaded.data.url,{headers:{'If-None-Match':read.headers.get('etag')}})).status,304);
  console.log(JSON.stringify({pages:'OK',products:products.data.length,sessionAndPermissions:'OK (temporary local fixture)',orders:'creation, idempotency, stock, UUID, cancellation: OK',media:'upload, public read, ETag 304: OK',mailSent:false},null,2));
} finally {
  const queries=['BEGIN;'];
  if(orderId) queries.push(`UPDATE product_variants v SET stock=v.stock+r.quantity FROM inventory_reservations r WHERE r.product_variant_id=v.id AND r.order_id='${orderId}' AND r.status='active'; DELETE FROM audit_log WHERE entity_name='orders' AND entity_id='${orderId}'; DELETE FROM payments WHERE order_id='${orderId}'; DELETE FROM orders WHERE id='${orderId}';`);
  if(imageId) queries.push(`DELETE FROM content_images WHERE id='${imageId}';`);
  queries.push(`DELETE FROM auth_sessions WHERE user_id='${profileId}'; DELETE FROM profiles WHERE id='${profileId}'; DELETE FROM auth.users WHERE id='${profileId}'; COMMIT;`);
  sql(queries.join('\n'));
}
