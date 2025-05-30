async function proxyFetch(url, opts) {
  return await fetch("/proxy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, opts }),
  });
}

function getBestFormat(formats, mimePrefix) {
  return _.sortBy(
    formats.filter(({ mimeType }) => mimeType.startsWith(mimePrefix)),
    ["width", "bitrate"],
  ).pop();
}

async function setupVideo(videoId, videoElt) {
  let resp = await proxyFetch(`https://www.youtube.com/embed/${videoId}`);
  if (!resp.ok) {
    throw new Error(`Status ${resp.status} ${resp.statusText}`);
  }
  let respHtml = await resp.text();
  let ytcfgJs = respHtml.match(/ytcfg\.set\((.*?)\);/)[1];
  let ytcfg = JSON.parse(ytcfgJs);
  resp = await proxyFetch("https://www.youtube.com/youtubei/v1/player", {
    method: "POST",
    headers: {
      "X-Goog-AuthUser": "0",
      Origin: "https://www.youtube.com",
    },
    body: JSON.stringify({
      videoId,
      context: {
        client: {
          clientName: ytcfg.INNERTUBE_CLIENT_NAME,
          clientVersion: ytcfg.INNERTUBE_CLIENT_VERSION,
        },
      },
    }),
  });
  if (!resp.ok) {
    throw new Error(`Status ${resp.status} ${resp.statusText}`);
  }
  let playerData = await resp.json();
  let formats = playerData.streamingData.adaptiveFormats;
  let videoStream = getBestFormat(formats, "video/").url;
  let audioStream = getBestFormat(formats, "audio/").url;
  console.log(videoStream);
  console.log(audioStream);
}

document.getElementById("input-video-id").value = Cookies.get("videoId") || "";

document.getElementById("form").addEventListener("submit", async (event) => {
  event.preventDefault();

  let videoId = document.getElementById("input-video-id").value;
  Cookies.set("videoId", videoId, {
    expires: 1000 * 365,
    sameSite: "Strict",
  });

  await setupVideo(videoId, document.getElementById("video"));
});
