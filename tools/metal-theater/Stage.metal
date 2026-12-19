#include <metal_stdlib>
using namespace metal;
struct Instance {
  float2 center, axisX, axisY, extent;
  float radius, stroke, alpha, progress;
  uint kind, top, bottom, line;
  float4 uv;
};
struct Varying {
  float4 pos [[position]];
  float2 local;
  uint id [[flat]];
};
vertex Varying project(uint v [[vertex_id]], uint i [[instance_id]], constant float2 &size [[buffer(0)]],
                       const device Instance *list [[buffer(1)]]) {
  const device Instance &s = list[i];
  float2 st = float2(v & 1, v >> 1);
  float2 local = 2 * st - 1;
  if (s.kind == 3)
    local = v == 3 ? float2(0, 1) : st;
  else if (s.kind < 2)
    local *= 1.0f + 0.85f / max(float2(.25), s.extent * length(s.axisX) / max(s.extent.x, .001f));
  float2 world = s.center + local.x * s.axisX + local.y * s.axisY;
  return {float4((world / size - .5f) * float2(2, -2), 0, 1), local, i};
}
half3 rgb(uint c) { return half3((c >> 16) & 255, (c >> 8) & 255, c & 255) / 255.h; }
fragment half4 ink(Varying in [[stage_in]], const device Instance *list [[buffer(1)]],
                   texture2d<half> atlas [[texture(0)]], texture2d<half> painting [[texture(1)]],
                   texture2d<half> second [[texture(2)]]) {
  const device Instance &s = list[in.id];
  float2 q = in.local, p = q * s.extent;
  half a = half(s.alpha);
  half3 col = mix(rgb(s.top), rgb(s.bottom), half(saturate(.5 + .5 * q.y)));
  if (s.kind == 8 || s.kind == 9) {
    constexpr sampler camera(filter::linear, address::clamp_to_edge);
    float2 uv = s.uv.xy + (.5f + .5f * q) * s.uv.zw;
    return s.kind == 8 ? painting.sample(camera, uv) : second.sample(camera, uv);
  } else if (s.kind < 2) {
    float2 d = abs(p) - s.extent + s.radius;
    float sd = s.kind == 1 ? (length(q) - 1) * min(s.extent.x, s.extent.y)
                           : length(max(d, 0.0f)) + min(max(d.x, d.y), 0.0f) - s.radius;
    float aa = max(.01f, fwidth(sd));
    a *= half(saturate(.5f - sd / aa));
    if (s.stroke > 0)
      col = mix(col, rgb(s.line), half(saturate(.5f + (sd + s.stroke) / aa)));
  } else if (s.kind == 2) {
    float f = saturate(1 - dot(q, q));
    a *= half(f * f * f * f);
  } else if (s.kind == 4) {
    constexpr sampler sample(coord::pixel, filter::linear, address::clamp_to_edge);
    half4 mask = atlas.sample(sample, s.uv.xy + s.uv.zw * (q * .5f + .5f));
    half3 fill =
        mix(rgb(s.top), rgb(s.bottom), half(saturate((s.progress - (q.x * .5 + .5)) * s.uv.z * .4 + .5)));
    col = mix(rgb(s.line), fill, mask.r);
    a *= mask.a;
  } else if (s.kind == 5) {
    float2 st = .5f + .5f * q;
    float t = s.uv.x, beat = s.uv.y;
    float taper = 1.0 - st.y;
    float2 rays = float2(st.x, 1 - st.x) - float2(.12, .16);
    rays -= st.y * (.45 + .32 * sin(t * 1.34 + float2(0, 2.1)));
    float2 shaft = 1 - smoothstep(float2(.01), float2(.05 + st.y * .2), abs(rays));
    float curtain = .5 + .5 * cos(118 * st.x + q.y * q.y * 4 + sin(t * .8 + st.x * 12) * 1.6);
    col *= half(.74 + .26 * curtain);
    col += rgb(s.line) * half((shaft.x + shaft.y) * (.48 + .15 * beat) * taper);
    col += half3(.23, .12, .2) * half(saturate(1 - dot(q, q)));
  } else if (s.kind == 7) {
    a *= half(.91 * smoothstep(-1.f, .65f, q.y));
  } else if (s.kind == 6) {
    float2 uv = in.pos.xy;
    float2 k = fract(uv * float2(.1031, .11369) + .012 * floor(s.uv.x * 12));
    k += dot(k, k.yx + 19.19);
    float noise = fract(k.x * k.y);
    float shade = smoothstep(.49, 1.9, dot(q, q));
    a *= half(.22 * shade + .033 * noise);
    col = half3(.08, .025, .16);
  }
  return half4(col * a, a);
}
