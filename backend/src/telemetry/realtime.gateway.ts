import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

/** Pushes events to the clients of one organization (and to platform administrators). */
@WebSocketGateway({ cors: { origin: process.env.CORS_ORIGIN ?? 'http://localhost:4200' } })
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(private readonly jwt: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const user = await this.jwt.verifyAsync(String(client.handshake.auth?.token ?? ''));
      if (user.role === 'PLATFORM_ADMIN') await client.join('admin');
      else if (user.organizationId) await client.join('org:' + user.organizationId);
      else throw new Error('No organization');
      // The socket must not outlive its access token.
      const timer = setTimeout(() => client.disconnect(true), user.exp * 1000 - Date.now());
      client.on('disconnect', () => clearTimeout(timer));
    } catch {
      client.disconnect(true);
    }
  }

  publish(organizationId: string, event: 'reading' | 'device-status' | 'incident', payload: unknown) {
    this.server.to(['org:' + organizationId, 'admin']).emit(event, payload);
  }
}
