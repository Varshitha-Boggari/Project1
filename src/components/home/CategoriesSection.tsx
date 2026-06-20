import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ScrollReveal } from "@/components/ui/motion";
import categoryVegetables from "@/assets/category-vegetables.jpg";
import categoryFruits from "@/assets/category-fruits.jpg";
import categoryDairy from "@/assets/category-dairy.jpg";
import categoryGrains from "@/assets/category-grains.jpg";

const categories = [
  { id: "vegetables", name: "Vegetables", image: categoryVegetables, color: "from-primary/20" },
  { id: "fruits", name: "Fruits", image: categoryFruits, color: "from-accent/20" },
  { id: "dairy", name: "Dairy", image: categoryDairy, color: "from-secondary" },
  { id: "grains", name: "Grains", image: categoryGrains, color: "from-muted" },
];

export function CategoriesSection() {
  return (
    <section className="py-6 md:py-12">
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <h2 className="text-lg md:text-2xl font-bold text-foreground mb-4 md:mb-6">
            Popular Categories
          </h2>
        </ScrollReveal>

        {/* Mobile - Horizontal Scroll */}
        <div className="md:hidden flex gap-3 overflow-x-auto hide-scrollbar pb-2">
          {categories.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link
                to={`/products?category=${category.id}`}
                className="flex-shrink-0 group"
              >
                <motion.div 
                  className="w-20 flex flex-col items-center gap-2"
                  whileTap={{ scale: 0.95 }}
                >
                  <motion.div 
                    className="w-16 h-16 rounded-2xl overflow-hidden shadow-card bg-card p-1"
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.2 }}
                  >
                    <img
                      src={category.image}
                      alt={category.name}
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </motion.div>
                  <span className="text-xs font-medium text-foreground text-center">
                    {category.name}
                  </span>
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Desktop - Grid */}
        <div className="hidden md:grid grid-cols-4 gap-6">
          {categories.map((category, index) => (
            <ScrollReveal key={category.id} delay={index * 0.1}>
              <Link
                to={`/products?category=${category.id}`}
                className="group block"
              >
                <motion.div 
                  className="relative h-40 rounded-2xl overflow-hidden shadow-card bg-card"
                  whileHover={{ y: -4, boxShadow: "var(--shadow-elevated)" }}
                  transition={{ duration: 0.2 }}
                >
                  <img
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-t ${category.color} to-transparent`} />
                  <div className="absolute inset-0 flex items-end p-4">
                    <h3 className="text-lg font-semibold text-foreground bg-card/90 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-soft">
                      {category.name}
                    </h3>
                  </div>
                </motion.div>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
