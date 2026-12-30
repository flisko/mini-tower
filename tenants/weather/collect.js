// The free forecast of open-meteo.com, no account needed. It is only asked when the config has a place.
export const every = 900;
export async function collect({ options: { lat, lon, units = "celsius" }, get }) {
    if (lat == null || lon == null) return null;
    const f = units === "fahrenheit",
        j = await get(
            `https://api.open-meteo.com/v1/forecast?latitude=${+lat}&longitude=${+lon}&current=temperature_2m,weather_code,snow_depth,wind_speed_10m&daily=sunrise,sunset&forecast_days=1&timezone=auto${f ? "&temperature_unit=fahrenheit&wind_speed_unit=mph" : ""}`,
        ),
        c = j.current;
    return {
        temp: c.temperature_2m,
        code: c.weather_code,
        snow: c.snow_depth || 0,
        wind: c.wind_speed_10m,
        windUnit: f ? " mph" : " km/h",
        sunrise: j.daily?.sunrise?.[0]?.slice(11),
        sunset: j.daily?.sunset?.[0]?.slice(11),
    };
}
