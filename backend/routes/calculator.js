const express = require('express');
const router = express.Router();
const { validateBody, calculatorSchema } = require('../validation');

const round2 = (v) => Math.round(v * 100) / 100;

function calcularPreco({
    weight_g,
    price_per_kg,
    print_time_hours,
    energy_cost_kwh,
    packaging_cost,
    failure_rate,
    extra_costs,
    markup_percent,
    marketplace_fee
}) {
    const PRINTER_WATTAGE = 150;

    const custoMaterial = (price_per_kg / 1000) * weight_g;
    const custoEnergia = (PRINTER_WATTAGE / 1000) * print_time_hours * energy_cost_kwh;
    const custoBase = custoMaterial + custoEnergia + packaging_cost + extra_costs;
    const custoComFalha = custoBase * (1 + failure_rate / 100);
    const custoTotal = custoComFalha;
    const precoComMarkup = custoTotal * (1 + markup_percent / 100);
    const precoFinal = precoComMarkup / (1 - marketplace_fee / 100);
    const lucro = precoFinal - custoTotal;

    return {
        custoMaterial: round2(custoMaterial),
        custoEnergia: round2(custoEnergia),
        custoTotal: round2(custoTotal),
        precoSugerido: round2(precoFinal),
        lucro: round2(lucro)
    };
}

// POST /api/calculator — calculate price without saving
router.post('/', validateBody(calculatorSchema), (req, res) => {
    try {
        const {
            weight_g, price_per_kg, print_time_hours, energy_cost_kwh,
            packaging_cost, failure_rate, extra_costs, markup_percent, marketplace_fee
        } = req.validatedBody;

        const result = calcularPreco({
            weight_g, price_per_kg, print_time_hours, energy_cost_kwh,
            packaging_cost, failure_rate, extra_costs, markup_percent, marketplace_fee
        });

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
