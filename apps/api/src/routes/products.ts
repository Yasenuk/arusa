import { Router } from "express";
import { createProduct, getProducts, getProductsByIds, ProductFilters } from "../services/product.service";
import { searchProducts, indexProductVariant, suggestProducts } from "../services/search.service";

const router = Router();

import { adminMiddleware } from '../middlewares/admin';
import { authMiddleware } from '../middlewares/auth';
import { timed } from "../middlewares/serverTiming";

router.post("/admin/products", authMiddleware, adminMiddleware, async (req, res) => {
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  try {
    const { title, description, article, category_id, product_variants } = req.body;

    if (!Array.isArray(product_variants) || product_variants.length === 0) {
      return res.status(400).json({ error: "Потрібен хоча б один варіант" });
    }

    for (const v of product_variants) {
      if (!v.sku) return res.status(400).json({ error: "SKU обовʼязковий" });
      if (!v.price || isNaN(v.price) || Number(v.price) <= 0)
        return res.status(400).json({ error: "Невірна ціна" });
      if (v.quantity == null || isNaN(v.quantity) || Number(v.quantity) < 0)
        return res.status(400).json({ error: "Невірна кількість" });
      if (!Array.isArray(v.product_images) || v.product_images.length === 0)
        return res.status(400).json({ error: "Потрібен хоча б один файл зображення" });
    }

    const product = await timed(res, 'db', async () => await createProduct(title, description, article, category_id, product_variants));

    for (const v of product.product_variants ?? []) {
      indexProductVariant(v.id).catch(console.error);
    }

    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Помилка при створенні продукту" });
  }
});

router.get("/products/suggest", async (req, res) => {
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  try {
    const q = String(req.query.q ?? '').trim();
    if (q.length < 2) return res.json([]);
    const suggestions = await suggestProducts(q);
    res.json(suggestions);
  } catch (err) {
    res.json([]);
  }
});

router.get("/products", async (req, res) => {
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  try {
    if (req.query.ids) {
      const ids = String(req.query.ids)
        .split(",")
        .map(Number)
        .filter(Boolean);

      if (!ids.length) {
        return res.status(400).json({ error: "Невірні ID продуктів" });
      }

      const allVariants = String(req.query.all) === "true";
      const products = await timed(res, 'db', async () => await getProductsByIds(ids, allVariants));
      return res.json(products);
    }

    const filters: ProductFilters = {
      category: req.query.category as string | undefined,
      sort: req.query.sort as ProductFilters['sort'],
      search: req.query.search as string | undefined,
      color: req.query.color as string | undefined,
      material: req.query.material as string | undefined,
      availability: req.query.availability as ProductFilters['availability'],
      price_min: req.query.price_min ? Number(req.query.price_min) : undefined,
      price_max: req.query.price_max ? Number(req.query.price_max) : undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Math.min(Number(req.query.limit), 100) : 12,
    };

    if (filters.search) {
      const { variantIds, total } = await searchProducts(filters);
      const data = variantIds.length ? await getProductsByIds(variantIds) : [];
      return res.json({
        data,
        total,
        page: filters.page ?? 1,
        totalPages: Math.ceil(total / (filters.limit ?? 12)),
      });
    }

    const result = await getProducts(filters);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Помилка при отриманні продуктів" });
  }
});

export default router;