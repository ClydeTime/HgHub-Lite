// Original example for this adapter. Public test media, not a movie source.
export const meta = {
  id: "hg.demo",
  name: "公开测试片源",
  version: "1.0.0",
  protocol: 1,
  description: "用于验证 MP4 / HLS 播放。",
  settings: [ {
    key: "videoUrl",
    type: "text",
    label: "自定义 HTTPS 视频地址",
    default: ""
  } ]
};

export default hg => {
  const cards = [ {
    id: "flower",
    title: "Flower · MP4 测试",
    description: "MDN 的公开花朵测试短片。",
    type: "short"
  }, {
    id: "hls",
    title: "Apple · HLS 测试",
    description: "Apple BipBop 自适应流，需 Safari 原生 HLS 支持。",
    type: "short"
  } ];
  const custom = hg.settings.get("videoUrl");
  if (custom) cards.push({
    id: "custom",
    title: "我的视频",
    type: "other"
  });
  return {
    home: {
      getSections: () => ({
        items: [ {
          id: "test",
          title: "播放验证",
          layout: "row",
          items: cards
        } ],
        next: null
      })
    },
    search: {
      search: ({query: query}) => ({
        items: cards.filter(x => x.title.toLowerCase().includes(query.toLowerCase())),
        next: null
      })
    },
    media: {
      getDetail: ({id: id}) => {
        const c = cards.find(x => x.id === id);
        if (!c) throw new hg.PluginError("NOT_FOUND", "没有该内容");
        return {
          ...c,
          playlists: [ {
            id: "main",
            label: "默认线路",
            episodes: [ {
              id: id,
              index: 1,
              label: "播放"
            } ]
          } ]
        };
      },
      resolvePlayback: ({episodeId: episodeId}) => ({
        streams: [ {
          url: episodeId === "custom" ? custom : episodeId === "hls" ? "https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_4x3/bipbop_4x3_variant.m3u8" : "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
          format: episodeId === "hls" ? "hls" : "progressive"
        } ]
      })
    }
  };
};
