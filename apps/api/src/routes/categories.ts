import { Router } from "express";
import { createCategory, getCategories } from "../services/category.service";
import { authMiddleware } from "../middlewares/auth";
import { adminMiddleware } from "../middlewares/admin";

const router = Router();

router.post("/admin/categories", authMiddleware, adminMiddleware, async (req, res) => {
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  try {
    const { name, parent_id } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Назва категорії обов'язкова" });
    }

    const category = await createCategory(name, parent_id);

    res.json(category);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Помилка при створенні категорії" });
  }
});

router.get("/categories", async (req, res) => {
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  try {
    const categories = await getCategories();
    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Помилка при отриманні категорій" });
  }
});

export default router;