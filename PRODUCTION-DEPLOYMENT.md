# 🚀 Production Deployment Guide

## Deploy to floatingclock.zelusottomayor.com

This guide will walk you through deploying your floating clock app to production with SSL support.

## 📋 Prerequisites

1. **VPS/Server** (DigitalOcean, Linode, AWS EC2, etc.)
   - Ubuntu 20.04+ or Debian 11+
   - At least 1GB RAM, 20GB storage
   - Public IP address

2. **Domain DNS Setup**
   - Point `floatingclock.zelusottomayor.com` to your server IP
   - Wait for DNS propagation (can take up to 24 hours)

3. **Local Environment**
   - Docker Desktop running
   - Ruby 3.2.4
   - Node.js 18+

## 🔧 Server Setup

### 1. Connect to Your Server
```bash
ssh root@YOUR_SERVER_IP
```

### 2. Update System
```bash
apt update && apt upgrade -y
```

### 3. Install Docker
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Start and enable Docker
systemctl start docker
systemctl enable docker

# Add your user to docker group (optional)
usermod -aG docker $USER
```

### 4. Setup Firewall
```bash
# Allow SSH, HTTP, and HTTPS
ufw allow ssh
ufw allow 80
ufw allow 443
ufw enable
```

## 🏠 Local Setup

### 1. Update Server IP
Edit `config/deploy.yml` and replace `YOUR_SERVER_IP_HERE` with your actual server IP:

```yaml
servers:
  web:
    - 123.456.789.123  # Your actual server IP
```

### 2. Setup Rails Master Key
```bash
# Copy the secret key from above
echo "64a00413016b008cf5e1d3a6f6151c373a6c58bb7b53eb52e5623fec38e9174f7919a03c3d40d358f19522058e502b461cdf624677f9883cb40ddac977324cf3" > .kamal/secrets
```

### 3. Test SSH Connection
```bash
# Test SSH access (replace with your server IP)
ssh root@YOUR_SERVER_IP
```

## 🚀 Deploy to Production

### Option 1: Use the Production Script (Recommended)
```bash
./deploy-production.sh
```

### Option 2: Manual Deployment
```bash
# Build production assets
RAILS_ENV=production yarn build:css
RAILS_ENV=production yarn build

# Precompile assets
RAILS_ENV=production bin/rails assets:precompile

# Deploy with KAMAL
bin/kamal deploy
```

## 🔍 Verify Deployment

### 1. Check App Status
```bash
bin/kamal app exec --interactive --reuse "bin/rails about"
```

### 2. View Logs
```bash
bin/kamal logs
```

### 3. Test the App
Visit: https://floatingclock.zelusottomayor.com

## 🛠️ Post-Deployment

### 1. Monitor Performance
```bash
# View real-time logs
bin/kamal logs -f

# Check app status
bin/kamal app exec --interactive --reuse "bin/rails console"
```

### 2. Setup Monitoring (Optional)
```bash
# Check system resources
bin/kamal app exec --interactive --reuse "htop"

# Check Docker containers
bin/kamal app exec --interactive --reuse "docker ps"
```

## 🔄 Updates and Maintenance

### Deploy Updates
```bash
# After making changes to your code
./deploy-production.sh
```

### Rollback if Needed
```bash
bin/kamal rollback
```

### Database Management
```bash
# Access database console
bin/kamal app exec --interactive --reuse "bin/rails dbconsole"

# Run migrations
bin/kamal app exec --interactive --reuse "bin/rails db:migrate"
```

## 🚨 Troubleshooting

### Common Issues

1. **SSL Certificate Issues**
   - Ensure DNS is pointing to your server
   - Check firewall allows ports 80 and 443
   - Verify domain is accessible

2. **Deployment Fails**
   - Check server has enough disk space
   - Verify Docker is running
   - Check SSH access

3. **App Not Loading**
   - Check KAMAL logs: `bin/kamal logs`
   - Verify app is running: `bin/kamal app exec --interactive --reuse "ps aux | grep puma"`

### Debug Commands
```bash
# Check app status
bin/kamal app exec --interactive --reuse "bin/rails about"

# Check environment
bin/kamal app exec --interactive --reuse "env | grep RAILS"

# Check database
bin/kamal app exec --interactive --reuse "bin/rails db:version"
```

## 📊 Performance Tips

1. **Enable Caching**
   - Assets are automatically cached
   - Consider Redis for session storage

2. **Database Optimization**
   - SQLite is fine for small apps
   - Consider PostgreSQL for larger scale

3. **Monitoring**
   - Use `bin/kamal logs` for real-time monitoring
   - Set up log rotation

## 🔒 Security Considerations

1. **Keep Dependencies Updated**
   ```bash
   bundle update
   yarn upgrade
   ```

2. **Regular Backups**
   ```bash
   # Backup database
   bin/kamal app exec --interactive --reuse "bin/rails db:dump"
   ```

3. **SSL Certificate Renewal**
   - Let's Encrypt certificates auto-renew
   - Monitor expiration dates

## 🆘 Support

If you encounter issues:

1. Check the logs: `bin/kamal logs`
2. Verify server connectivity
3. Check DNS propagation
4. Review firewall settings
5. Consult [KAMAL documentation](https://kamal-deploy.org/)

## 🎯 Next Steps

After successful deployment:

1. **Test all features** on the live site
2. **Setup monitoring** and alerts
3. **Configure backups** for your data
4. **Consider CI/CD** for automated deployments
5. **Setup analytics** to track usage

---

**Your floating clock will be live at: https://floatingclock.zelusottomayor.com** 🎉
