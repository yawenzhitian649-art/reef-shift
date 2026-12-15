import assert from "node:assert/strict";
import { Room, version, validState } from "../src/core/room.js";
for (const anonymous of [true, false]) {
  const r = new Room(15, "試験");
  for (let id = 1; id < 15; id++) r.add(id, { name: "Crew" + id, v: version });
  r.options.anonymous = anonymous;
  r.options.discuss = 10;
  r.presentations = true;
  r.command(0, { t: "start" }, 0);
  for (const q of r.members.values()) q.job = q.id === 13 ? "impostor" : "crew";
  const stage = (time, value) => {
    r.tick(time, 0.05);
    const s = r.view(0);
    assert(validState(s));
    assert.equal(s.stage, value);
  };
  stage(0, "launch");
  r.command(0, { t: "move", seq: 1, x: 1, y: 0 }, 1000);
  assert.equal(r.members.get(0).seq, -1);
  stage(1450, "role");
  stage(4100, null);
  r.match.enter(r.members.get(0), "緊急会議");
  stage(4200, "emergency");
  stage(5800, null);
  r.remove(14);
  assert(r.view(0).roster[14].disconnected);
  r.command(0, { t: "vote", turn: 1, id: 13 }, 6200);
  assert.equal(r.view(0).meeting.voted.length, 0);
  stage(15800, null);
  for (let i = 0; i < 14; i++)
    r.command(i, { t: "vote", turn: 1, id: 13 }, 15900);
  stage(15900, "tally");
  assert.equal(Boolean(r.view(0).summary.ballots), !anonymous);
  r.command(0, { t: "return" }, 16100);
  stage(19050, "eject");
  stage(21550, null);
  assert.equal(r.view(0).result.winner, "crew");
}
console.log(
  "15 seats: stages, input locks, disconnect, vote privacy, outcome passed",
);
