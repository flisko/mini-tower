// The sky over the town: sunrise, clouds, rain, snow, fog and thunder.
// Reading: { temp, code, snow, wind, sunrise: "07:43", sunset: "16:24", inside }. code = WMO weather code, snow = metres on the ground, inside is optional.
// Config: { "lat": 52.52, "lon": 13.41, "units": "celsius" }
import { P, rect, dither } from "../../engine/kit.js";

const flakes = [];

export default {
    name: "Weather",
    outside: { x: 122, y: 3, w: 56, h: 28 },
    front({ data, t, sky }) {
        // in front of the houses
        const w = data || {},
            c = w.code || 0,
            snow = (c >= 71 && c <= 77) || c === 85 || c === 86,
            rain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
        if (c === 45 || c === 48)
            for (let i = 0; i < 3; i++)
                for (let k = 0; k < 24; k++) {
                    const x = k * 4,
                        v = Math.sin(k * 0.45 + t * (0.12 + i * 0.05) + i * 2);
                    if (v > -0.35) dither(x, 99 + i * 7 + Math.round(v * 2), 4, 5, sky.dark ? "#8f95c9" : P.white, 0.18 + v * 0.22);
                } /* fog between the houses, above the van and its number */
        if (!snow && !rain) return void (flakes.length = 0);
        while (flakes.length < (snow ? 90 : 110)) flakes.push([Math.random() * 320, Math.random() * 138, Math.random()]);
        for (const p of flakes) {
            p[1] += snow ? 0.5 + p[2] * 0.7 : 5 + p[2] * 2;
            p[0] += snow ? Math.sin(t + p[2] * 9) * 0.4 : -0.8;
            if (p[1] > 136) {
                p[1] = 0;
                p[0] = Math.random() * 330;
            }
            if (p[0] < 95 || p[1] < 44) rect(p[0], p[1], 1, snow ? 1 : 3, snow ? P.white : "#a8c8e8");
        }
        if (c >= 95 && Math.random() < 0.02) dither(0, 0, 320, 138, P.white, 0.6);
    },
    card({ data }) {
        return [
            ["OUTSIDE", data.temp.toFixed(1) + "°"],
            ...(data.inside != null ? [["INSIDE", data.inside.toFixed(1) + "°"]] : []),
            ...(data.wind != null ? [["WIND", Math.round(data.wind) + (data.windUnit || " km/h")]] : []),
            ...(data.sunrise && data.sunset ? [["SUN", data.sunrise + "-" + data.sunset]] : []),
        ];
    },
    demo({ query }) {
        const q = query.has.bind(query);
        return {
            temp: q("snow") ? -1.4 : 12.4,
            code: q("snow") ? 73 : q("rain") ? 63 : q("fog") ? 45 : 1,
            snow: q("snow") ? 0.08 : 0,
            wind: 9,
            sunrise: "07:43",
            sunset: "17:24",
        };
    },
};
