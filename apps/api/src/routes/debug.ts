import { Router } from "express";

const router = Router();

const port = process.env.PORT || 3000;

router.get("/debug/slow", async (req, res) => {
	await new Promise(resolve => setTimeout(resolve, 10_000));
	res.json({ ok: true });
});

router.get('/debug/net', (req, res) => {
	res.json({
		ip: req.ip,
		protocol: req.protocol,
		xff: req.get('x-forwarded-for'),
		xfp: req.get('x-forwarded-proto'),
	});
});

router.get('/debug/call-slow', async (req, res) => {
	try {
		const r = await fetch(`http://localhost:${port}/api/debug/slow`, {
			signal: AbortSignal.timeout(2000),
		});
		if (!r.ok) {
			throw new Error(`Request failed with status ${r.status}`);
		}
		res.json(await r.json());
	} catch (err) {
		if (err instanceof Error && err.name === 'TimeoutError') {
			console.warn('debug/slow не відповів за 2 с');
			return res.status(504).json({ error: 'Сервіс не відповів вчасно' });
		}
		console.error(err);
		return res.status(502).json({ error: 'Помилка зовнішнього сервісу' });
	}
});

export default router;