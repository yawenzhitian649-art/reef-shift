import { pause } from "../tasks/catalog.js";
import { version } from "./room.js";
// Connection numbers are transient. Only the host binds a connection to a seat.
export class Seats {
  constructor(room) {
    this.room = room;
    this.byLink = new Map();
    this.seats = new Map();
  }
  admit(link, msg, now) {
    this.expire(now);
    if (msg?.t !== "hello" || msg.v !== version || this.byLink.has(link))
      return { error: "参加情報が不正です" };
    let seat;
    if (msg.resume !== undefined) {
      seat = this.seats.get(msg.resume);
      if (!seat || seat.key !== msg.key)
        return { error: "再接続の有効期限が切れました" };
      if (seat.link !== null) return { error: "すでに接続中です", busy: true };
      const p = this.room.members.get(seat.id);
      p.offline = false;
      p.seq = -1;
      p.dir = [0, 0];
    } else {
      const error = this.room.add(link, msg);
      if (error) return { error };
      seat = {
        id: link,
        key: Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) =>
          x.toString(16).padStart(2, "0"),
        ).join(""),
      };
      this.seats.set(link, seat);
    }
    seat.link = link;
    seat.until = 0;
    this.byLink.set(link, seat);
    return { id: seat.id, key: seat.key };
  }
  lost(link, now, quit = false) {
    const seat = this.byLink.get(link);
    if (!seat) return;
    this.byLink.delete(link);
    seat.link = null;
    const p = this.room.members.get(seat.id);
    p.dir = [0, 0];
    p.offline = true;
    pause(p, now);
    seat.until = now + (quit ? 0 : this.room.options.reconnect * 1000);
    this.expire(now);
  }
  expire(now) {
    for (const [id, seat] of this.seats)
      if (seat.link === null && now >= seat.until) {
        this.seats.delete(id);
        this.room.remove(id);
      }
  }
}
