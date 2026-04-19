import bcrypt from 'bcryptjs';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
app.use(express.json());

// In-memory "Database"
let products = [
  { id: '1', name: 'Bánh Mì Việt Nam', price: 25000, category: 'Bánh mì', description: 'Bánh mì giòn tan, ruột đặc thơm mùi bơ sữa truyền thống.', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&auto=format&fit=crop', stock: 50 },
  { id: '2', name: 'Bánh Kem Dâu Tây', price: 350000, salePrice: 299000, category: 'Bánh kem', description: 'Cốt bánh bông lan mềm mịn, lớp kem tươi thượng hạng và dâu tây Đà Lạt tươi mọng.', image: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&auto=format&fit=crop', stock: 12 },
  { id: '3', name: 'Bánh Croissant Hạnh Nhân', price: 45000, category: 'Bánh ngọt', description: 'Bánh sừng bò ngàn lớp thơm mùi bơ Pháp với lớp phủ hạnh nhân giòn rụm.', image: 'https://images.unsplash.com/photo-1555507036-ab1f40388081?w=800&auto=format&fit=crop', stock: 25 },
  { id: '4', name: 'Bánh Mì Hoa Cúc', price: 85000, category: 'Bánh mì', description: 'Mềm mịn như tơ, thơm nồng nàn mùi hoa cúc và mật ong đặc trưng.', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&auto=format&fit=crop', stock: 18 },
  { id: '5', name: 'Bánh Tiramisu Ý', price: 55000, category: 'Bánh ngọt', description: 'Sự hòa quyện hoàn hảo giữa phô mai Mascarpone, cà phê Espresso và ca cao.', image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=800&auto=format&fit=crop', stock: 30 },
  { id: '6', name: 'Cupcake Socola', price: 35000, category: 'Bánh ngọt', description: 'Vị socola đen đậm đà kết hợp cùng lớp kem trang trí bắt mắt.', image: 'https://images.unsplash.com/photo-1519869325930-281384150729?w=800&auto=format&fit=crop', stock: 45 },
  { id: '7', name: 'Bánh Cookie Nguyên Cám', price: 15000, category: 'Bánh ngọt', description: 'Bánh quy hạt dinh dưỡng, ít đường, tốt cho sức khỏe.', image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800&auto=format&fit=crop', stock: 100 },
  { id: '8', name: 'Macaron Pháp Đủ Vị', price: 20000, category: 'Bánh ngọt', description: 'Lớp vỏ giòn xốp và nhân kem tan chảy, đậm chất nghệ thuật Pháp.', image: 'https://images.unsplash.com/photo-1558326567-98ae2405596b?w=800&auto=format&fit=crop', stock: 60 },
];

let orders: any[] = [];
const ADMIN_USER = {
  username: 'admin',
  // Password is 'admin123' hashed
  passwordHash: '$2a$10$w8.B9x7.j7x.V.k.Y.k.Y.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O.O' // This is a dummy, I'll re-hash in a bit or just use a simple check for demo
};

// --- API ROUTES ---

// Products
app.get('/api/products', (req, res) => {
  res.json(products);
});

app.post('/api/products', (req, res) => {
  const newProduct = { ...req.body, id: Date.now().toString() };
  products.push(newProduct);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  products = products.map(p => p.id === id ? { ...p, ...req.body } : p);
  res.json(products.find(p => p.id === id));
});

app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  products = products.filter(p => p.id !== id);
  res.status(204).send();
});

// Orders
app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const newOrder = { 
    ...req.body, 
    id: `ORD-${Date.now()}`, 
    status: 'Chờ xác nhận', 
    createdAt: new Date().toISOString() 
  };
  orders.push(newOrder);
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  orders = orders.map(o => o.id === id ? { ...o, status } : o);
  res.json(orders.find(o => o.id === id));
});

app.post('/api/products/sync', (req, res) => {
  const { products: newProducts } = req.body;
  if (Array.isArray(newProducts)) {
    products = newProducts;
    res.json({ message: 'Sync thành công' });
  } else {
    res.status(400).json({ message: 'Dữ liệu không hợp lệ' });
  }
});

app.post('/api/orders/sync', (req, res) => {
  const { orders: newOrders } = req.body;
  if (Array.isArray(newOrders)) {
    orders = newOrders;
    res.json({ message: 'Sync đơn hàng thành công' });
  } else {
    res.status(400).json({ message: 'Dữ liệu không hợp lệ' });
  }
});

// Admin Auth
app.post('/api/admin/login', async (req, res) => {
  const { username, password } = req.body;
  console.log('Login attempt:', { username, password });
  
  // Simple check for demo (admin/admin123)
  if (username === 'admin' && password === 'admin123') {
    res.json({ token: 'mock-admin-token', user: { username: 'admin' } });
  } else {
    res.status(401).json({ message: 'Sai tài khoản hoặc mật khẩu' });
  }
});

// Stats
app.get('/api/stats', (req, res) => {
  const totalRevenue = orders
    .filter(o => o.status === 'Hoàn thành')
    .reduce((sum, o) => sum + o.total, 0);
  
  const totalOrders = orders.length;
  
  // Group orders by month/day for chart
  const revenueByDay = orders.reduce((acc: any, order) => {
    const day = order.createdAt.split('T')[0];
    acc[day] = (acc[day] || 0) + order.total;
    return acc;
  }, {});

  const chartData = Object.entries(revenueByDay).map(([name, value]) => ({ name, value }));

  res.json({
    totalRevenue,
    totalOrders,
    chartData
  });
});

// Vite Middleware
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Bakery Server running on http://localhost:${PORT}`);
});
