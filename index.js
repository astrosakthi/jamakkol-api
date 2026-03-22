const express = require('express');
const swisseph = require('swisseph');
const app = express();

const PORT = process.env.PORT || 3000;

const PLANETS = {
    "Sun": swisseph.SE_SUN,
    "Moon": swisseph.SE_MOON,
    "Mars": swisseph.SE_MARS,
    "Mercury": swisseph.SE_MERCURY,
    "Jupiter": swisseph.SE_JUPITER,
    "Venus": swisseph.SE_VENUS,
    "Saturn": swisseph.SE_SATURN,
    "Rahu": swisseph.SE_TRUE_NODE
};

const getPlanetDegree = (julday, planetCode) => {
    return new Promise((resolve, reject) => {
        swisseph.swe_calc_ut(julday, planetCode, swisseph.SEFLG_SWIEPH, (result) => {
            if (result.error) reject(result.error);
            else resolve(result.longitude);
        });
    });
};

const getAscendant = (julday, lat, lon) => {
    return new Promise((resolve, reject) => {
        swisseph.swe_houses(julday, lat, lon, 'P', (result) => {
            if (result.error) reject(result.error);
            else resolve(result.ascendant);
        });
    });
};

app.get('/api/astrology', async (req, res) => {
    try {
        const { date, time, lat, lon } = req.query;

        if (!date || !time || !lat || !lon) {
            return res.status(400).json({ error: "date, time, lat, lon ஆகிய தகவல்கள் அவசியம்!" });
        }

        const istDate = new Date(`${date}T${time}+05:30`);
        const year = istDate.getUTCFullYear();
        const month = istDate.getUTCMonth() + 1;
        const day = istDate.getUTCDate();
        const hour = istDate.getUTCHours() + (istDate.getUTCMinutes() / 60) + (istDate.getUTCSeconds() / 3600);

        swisseph.swe_julday(year, month, day, hour, swisseph.SE_GREG_CAL, async (julday) => {
            let data = {
                planets: {},
                ascendant: 0
            };

            for (const [name, code] of Object.entries(PLANETS)) {
                data.planets[name] = await getPlanetDegree(julday, code);
            }
            data.planets["Ketu"] = (data.planets["Rahu"] + 180) % 360;
            data.ascendant = await getAscendant(julday, parseFloat(lat), parseFloat(lon));

            res.json(data);
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Astrology API is running on port ${PORT}`);
});
