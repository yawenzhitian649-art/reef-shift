import socket,struct
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM)
s.bind(('127.0.0.1',3479))
while True:
 d,a=s.recvfrom(4096)
 s.sendto(struct.pack('!HH',257,12)+d[4:20]+struct.pack('!HHHHI',32,8,1,a[1]^0x2112,0x7f000001^0x2112a442),a)
