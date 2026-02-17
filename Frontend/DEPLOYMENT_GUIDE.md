# 📖 دليل النشر - منصة WEPS

## مرحلة التطوير (Development)

### Backend

```bash
cd Backend

# تثبيت المكتبات
npm install

# تشغيل في وضع التطوير
npm run dev
# أو
npm run watch
```

### Frontend

```bash
cd Frontend

# تثبيت المكتبات
npm install

# تشغيل في وضع التطوير
npm run dev
```

---

## مرحلة الإنتاج (Production)

### 1. تحضير Backend

```bash
cd Backend

# بناء المشروع
npm run build

# تشغيل في وضع الإنتاج
NODE_ENV=production npm start
```

**ملاحظة:** قبل الإنتاج، تأكد من:
- تغيير `JWT_SECRET` في `.env` إلى سر قوي
- ضبط `NODE_ENV=production`
- إعداد PostgreSQL production database
- اختبار جميع APIs

---

### 2. تحضير Frontend

```bash
cd Frontend

# بناء المشروع
npm run build

# معاينة البناء
npm run preview
```

مجلد `dist/` سيحتوي على الملفات الجاهزة للنشر.

---

## خيارات النشر

### Backend Options

#### 1. VPS (موصى به)

**Prerequisites:**
- Ubuntu 20.04+ أو Debian 11+
- Node.js 18+
- PostgreSQL 12+
- Domain name

**Steps:**

```bash
# تحديث النظام
sudo apt update && sudo apt upgrade -y

# تثبيت Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# تثبيت PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# تثبيت PM2 (Process Manager)
sudo npm install -g pm2

# إعداد PostgreSQL
sudo -u postgres createdb weps_shipping_db
sudo -u postgres psql
CREATE USER weps_user WITH PASSWORD 'strong_password_here';
GRANT ALL PRIVILEGES ON DATABASE weps_shipping_db TO weps_user;
\q

# نسخ ملفات Backend
cd /var/www
mkdir -p weps-platform/backend
cd weps-platform/backend
# Upload your Backend files here

# تثبيت المكتبات
npm install --production

# نسخ ملف .env
cp .env.example .env
nano .env  # Edit with production values

# بناء المشروع
npm run build

# تشغيل باستخدام PM2
pm2 start dist/server.js --name "weps-backend"
pm2 save
pm2 startup
```

**Nginx Configuration:**

```nginx
# /etc/nginx/sites-available/weps-api
server {
    listen 80;
    server_name api.weps.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

#### 2. Docker

**Dockerfile (Backend):**

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]
```

**docker-compose.yml:**

```yaml
version: '3.8'

services:
  backend:
    build: ./Backend
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=weps_shipping_db
      - DB_USER=weps_user
      - DB_PASSWORD=password
    depends_on:
      - postgres

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=weps_shipping_db
      - POSTGRES_USER=weps_user
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

**Run:**

```bash
docker-compose up -d
```

---

### Frontend Options

#### 1. Vercel (موصى به)

```bash
# Install Vercel CLI
npm install -g vercel

# في مجلد Frontend
cd Frontend
vercel

# اتبع التعليمات
```

**vercel.json (optional):**

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "env": {
    "VITE_API_URL": "https://api.weps.com/api"
  }
}
```

---

#### 2. Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# في مجلد Frontend
cd Frontend
npm run build
netlify deploy --prod --dir=dist
```

---

#### 3. Nginx (VPS)

```nginx
# /etc/nginx/sites-available/weps-frontend
server {
    listen 80;
    server_name weps.com www.weps.com;
    root /var/www/weps-platform/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## SSL Certificate (HTTPS)

### Using Certbot (Let's Encrypt)

```bash
# تثبيت Certbot
sudo apt install certbot python3-certbot-nginx

# الحصول على شهادة SSL
sudo certbot --nginx -d weps.com -d www.weps.com -d api.weps.com

# تجديد تلقائي
sudo certbot renew --dry-run
```

---

## Database Backup

### Automated Backup Script

```bash
#!/bin/bash
# /home/weps/backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/home/weps/backups"
DB_NAME="weps_shipping_db"
DB_USER="weps_user"

mkdir -p $BACKUP_DIR

pg_dump -U $DB_USER $DB_NAME > $BACKUP_DIR/backup_$DATE.sql

# حذف النسخ القديمة (أكثر من 7 أيام)
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete

echo "Backup completed: backup_$DATE.sql"
```

**Add to crontab:**

```bash
crontab -e

# إضافة خط للنسخ الاحتياطي اليومي
0 2 * * * /home/weps/backup.sh
```

---

## Monitoring

### PM2 Monitoring

```bash
# عرض_logs
pm2 logs weps-backend

# عرض stats
pm2 monit

# إعادة تشغيل عند فشل
pm2 startup
pm2 save
```

### Health Check Endpoint

Backend لديه endpoint للفحص:

```bash
curl http://localhost:3001/health
```

---

## Troubleshooting

### المشاكل الشائعة

#### 1. "Cannot connect to database"

```bash
# تأكد من تشغيل PostgreSQL
sudo systemctl status postgresql

# تأكد من إعدادات .env
cat Backend/.env
```

#### 2. "Port already in use"

```bash
# البحث عن العملية التي تستخدم المنفذ
sudo lsof -i :3001
# أو
netstat -tulpn | grep :3001

# إيقاف العملية
kill -9 <PID>
```

#### 3. "CORS error"

تأكد من أن `CORS_ORIGIN` في `.env` يطابق عنوان Frontend:

```env
CORS_ORIGIN=https://weps.com
```

---

## Performance Optimization

### Backend

- تفعيل **connection pooling**
- استخدام **Redis** للـ caching
- تفعيل **gzip compression**
- استخدام **CDN** للـ static files

### Frontend

- **Code splitting** (Vite يفعّله تلقائياً)
- **Tree shaking** (Vite يفعّله تلقائياً)
- **Image optimization**
- **Lazy loading** للصور

---

## Security Checklist

### Before Production Launch

- [ ] تغيير جميع كلمات المرور الافتراضية
- [ ] استخدام قاعدة بيانات منفصلة للإنتاج
- [ ] تفعيل HTTPS
- [ ] إعداد Firewall (UFW)
- [ ] تفعيل Rate Limiting
- [ ] إعداد logging و monitoring
- [ ] نسخ احتياطي منتظم
- [ ] اختبار جميع APIs
- [ ] اختبار تحميل الحساب والدخول
- [ ] اختبار حفظ العمليات
- [ ] اختبار RTL layout

---

## Support

للدعم الفني:
- 📧 support@weps.com
- 📱 +967 1 510 656

---

<div align="center">
  <p>© 2024 WEPS Shipping Platform - جميع الحقوق محفوظة</p>
</div>
