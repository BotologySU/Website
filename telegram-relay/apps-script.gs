/* وسيط تليجرام لـ Botology SU (Google Apps Script — ببلاش)
   ليه؟ api.telegram.org محجوب أو بطيء جدًا على شبكات كتير في مصر، فطلبات الشحن والبلاغات والتقرير اليومي
   ما كانتش بتوصل من المتصفح. الموقع بيبعت الرسالة هنا، وسيرفرات جوجل بتبعتها لتليجرام.
   الرسايل بتروح لـ chat بتاعك بس — ومحدش يقدر يستخدمه يبعت لحد تاني.
   المساعدين (TG_HELPERS): بيوصلهم البلاغات والتقرير اليومي بس — طلبات الشحن ما بتوصلهمش أبدًا.
   Script properties: TG_TOKEN (توكن بوت التقارير) · TG_CHAT (الـ chat id بتاعك) · TG_HELPERS (بيتملى لوحده من addHelper) */

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ""; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function helpers_() { return prop_("TG_HELPERS").split(/[,\s]+/).filter(function (x) { return /^-?\d+$/.test(x); }); }

function send_(text, chat) {
  var tok = prop_("TG_TOKEN");
  chat = chat || prop_("TG_CHAT");
  if (!tok || !chat) return { ok: false, why: "TG_TOKEN أو TG_CHAT مش متحطين في Script properties" };
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + tok + "/sendMessage", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chat, text: text, disable_web_page_preview: true })
  });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  return j.ok ? { ok: true } : { ok: false, why: String(j.description || ("HTTP " + r.getResponseCode())) };
}

function doPost(e) {
  var b = {}; try { b = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (x) {}
  var text = String(b.text || "").slice(0, 4000);
  if (!text) return out_({ ok: false, why: "رسالة فاضية" });
  /* حد أقصى 150 رسالة كل 10 دقايق عشان محدش يغرّقك رسايل */
  var c = CacheService.getScriptCache(), n = +(c.get("n") || 0);
  if (n >= 150) return out_({ ok: false, why: "رسايل كتير — استنى شوية" });
  c.put("n", String(n + 1), 600);
  try {
    var res = send_(text);
    /* share=1 → بلاغ أو تقرير يومي: بيتبعت كمان للمساعدين. طلبات الشحن ما بيبقاش معاها share */
    if (b.share === 1 || b.share === "1") helpers_().forEach(function (h) { try { send_(text, h); } catch (x) {} });
    return out_(res);
  } catch (x) { return out_({ ok: false, why: String(x) }); }
}

function doGet() { return out_({ ok: true, relay: "botology" }); }

/* اختار test من فوق ودوس ▶ Run: لازم توصلك رسالة على تليجرام */
function test() { Logger.log(JSON.stringify(send_("✅ اختبار: وسيط تليجرام شغال مع Botology SU"))); }

/* إضافة مساعد: خلّيه يفتح البوت ويدوس Start ويبعت أي رسالة، وبعدها اختار addHelper ودوس ▶ Run */
function addHelper() {
  var tok = prop_("TG_TOKEN"), me = prop_("TG_CHAT");
  var r = UrlFetchApp.fetch("https://api.telegram.org/bot" + tok + "/getUpdates", { muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (!j.ok) { Logger.log("❌ " + (j.description || "مقدرتش أقرا رسايل البوت")); return; }
  var list = (j.result || []).map(function (u) { return (u.message || u.edited_message || {}).chat; })
    .filter(function (c) { return c && c.type === "private" && String(c.id) !== String(me); });
  if (!list.length) { Logger.log("❌ مفيش حد بعت للبوت — خلّي المساعد يدوس Start ويبعت أي رسالة، وجرّب تاني"); return; }
  var c = list[list.length - 1], H = helpers_();
  if (H.indexOf(String(c.id)) < 0) H.push(String(c.id));
  PropertiesService.getScriptProperties().setProperty("TG_HELPERS", H.join(","));
  send_("✅ اتضفت كمساعد في Botology SU — هيوصلك البلاغات والتقرير اليومي.", String(c.id));
  Logger.log("✅ اتضاف: " + [c.first_name, c.last_name].filter(String).join(" ") + (c.username ? " (@" + c.username + ")" : "") + " — عدد المساعدين: " + H.length);
}

/* شيل كل المساعدين: اختار removeHelpers ودوس ▶ Run */
function removeHelpers() { PropertiesService.getScriptProperties().setProperty("TG_HELPERS", ""); Logger.log("✅ اتشالوا كلهم"); }
