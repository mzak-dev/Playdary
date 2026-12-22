import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { claimedSteamId, fetchPlayers, isConfirmedBySteam, loginUrl, toPlayer, toRecentGames } from "../supabase/functions/_shared/steam.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const RETURN_TO = "https://mzak-dev.github.io/Playdary/connect/steam?state=abc";
const ID = "https://steamcommunity.com/openid/id/76561198000000001";
const answer = {
  "openid.ns": "http://specs.openid.net/auth/2.0",
  "openid.mode": "id_res",
  "openid.op_endpoint": "https://steamcommunity.com/openid/login",
  "openid.claimed_id": ID,
  "openid.identity": ID,
  "openid.return_to": RETURN_TO,
  "openid.signed": "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
};

test("login link returns to the app and uses its origin as realm", () => {
  const url = new URL(loginUrl(RETURN_TO));
  assert.equal(url.searchParams.get("openid.return_to"), RETURN_TO);
  assert.equal(url.searchParams.get("openid.realm"), "https://mzak-dev.github.io");
});

test("accepts only an answer meant for this return address and provider", () => {
  assert.equal(claimedSteamId(answer, RETURN_TO), "76561198000000001");
  assert.equal(claimedSteamId(answer, `${RETURN_TO}d`), null);
  assert.equal(claimedSteamId({ ...answer, "openid.op_endpoint": "https://evil.example/openid" }, RETURN_TO), null);
  assert.equal(claimedSteamId({ ...answer, "openid.mode": "cancel" }, RETURN_TO), null);
  assert.equal(claimedSteamId({ ...answer, "openid.signed": "signed,op_endpoint" }, RETURN_TO), null);
  const fake = "https://steamcommunity.com.evil.example/openid/id/76561198000000001";
  assert.equal(claimedSteamId({ ...answer, "openid.claimed_id": fake, "openid.identity": fake }, RETURN_TO), null);
});

test("asks Steam to confirm the signature", async () => {
  let sent = new URLSearchParams();
  globalThis.fetch = async (_url, init) => {
    sent = init!.body as URLSearchParams;
    return new Response("ns:http://specs.openid.net/auth/2.0\nis_valid:true\n");
  };
  assert.equal(await isConfirmedBySteam({ ...answer, state: "abc" }), true);
  assert.equal(sent.get("openid.mode"), "check_authentication");
  assert.equal(sent.has("state"), false);
  globalThis.fetch = async () => new Response("is_valid:false\n");
  assert.equal(await isConfirmedBySteam(answer), false);
});

test("reads the running game, including non-Steam shortcuts", () => {
  assert.deepEqual(toPlayer({ steamid: "1", personaname: "A", communityvisibilitystate: 3, gameid: "570", gameextrainfo: "Dota 2" }), { id: "1", name: "A", visible: true, app: "570", title: "Dota 2" });
  assert.deepEqual(toPlayer({ steamid: "1", communityvisibilitystate: 1 }), { id: "1", name: null, visible: false, app: null, title: null });
});

test("tells hidden games from an empty fortnight", () => {
  assert.equal(toRecentGames({}).visible, false);
  assert.deepEqual(toRecentGames({ total_count: 0 }), { visible: true, games: [] });
  assert.deepEqual(toRecentGames({ total_count: 1, games: [{ appid: 570, name: "Dota 2", playtime_2weeks: 60, playtime_forever: 90 }] }).games, [{ app: "570", title: "Dota 2", total: 90, recent: 60 }]);
});

test("network errors never quote the API key", async () => {
  globalThis.fetch = async (url) => {
    throw new TypeError(`error sending request for url (${url})`);
  };
  await assert.rejects(fetchPlayers("secret-key", ["1"]), (error: Error) => !error.message.includes("secret-key"));
});
