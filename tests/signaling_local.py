from aiohttp import web
import uuid
clients={}
async def handler(req):
 if 'id' not in req.query:return web.Response(text=str(uuid.uuid4()),headers={'Access-Control-Allow-Origin':'*'})
 ws=web.WebSocketResponse()
 await ws.prepare(req)
 src=req.query['id'];clients[src]=ws
 await ws.send_json(dict(type='OPEN'))
 try:
  async for m in ws:
   d=m.json();dst=d.get('dst')
   if dst in clients:await clients[dst].send_json(dict(d,src=src))
   elif dst:await ws.send_json(dict(type='EXPIRE',src=dst))
 finally:clients.pop(src,None)
 return ws
app=web.Application();app.router.add_get('/{path:.*}',handler);web.run_app(app,host='127.0.0.1',port=9000)
