# Deployment Guide - Floating Clock Rails App

This guide covers deploying the Floating Clock app using both local development and KAMAL production deployment.

## Local Development

### Quick Start

1. **Setup the environment**:
   ```bash
   rbenv local 3.2.4
   bundle install
   yarn install
   ```

2. **Build assets**:
   ```bash
   yarn build:css
   yarn build
   ```

3. **Setup database**:
   ```bash
   bin/rails db:create db:migrate
   ```

4. **Start the server**:
   ```bash
   bin/rails server -p 3000
   ```

5. **Visit**: http://localhost:3000

### Using the Deploy Script

For a one-command setup:

```bash
chmod +x deploy.sh
./deploy.sh
```

This will:
- Build all assets
- Setup the database
- Start the Rails server

## Production Deployment with KAMAL

### Prerequisites

- Docker installed and running
- Server with SSH access
- Domain name (optional, for SSL)

### Configuration

1. **Update `config/deploy.yml`**:
   ```yaml
   servers:
     web:
       - your-server-ip-here
   ```

2. **Setup secrets**:
   ```bash
   # Add your Rails master key
   echo "your_master_key_here" > .kamal/secrets
   ```

### Deployment

1. **Build assets**:
   ```bash
   yarn build:css
   yarn build
   ```

2. **Deploy with KAMAL**:
   ```bash
   bin/kamal deploy
   ```

3. **Or use the deployment script**:
   ```bash
   chmod +x deploy-kamal.sh
   ./deploy-kamal.sh
   ```

### KAMAL Commands

- `bin/kamal deploy` - Deploy the application
- `bin/kamal logs` - View application logs
- `bin/kamal app exec --interactive --reuse "bin/rails console"` - Rails console
- `bin/kamal app exec --interactive --reuse bash` - Server shell
- `bin/kamal rollback` - Rollback to previous version

### SSL Configuration

To enable SSL with Let's Encrypt:

1. **Uncomment the proxy section** in `config/deploy.yml`:
   ```yaml
   proxy:
     ssl: true
     host: your-domain.com
   ```

2. **Update the host** to your actual domain

3. **Deploy**:
   ```bash
   bin/kamal deploy
   ```

## Asset Building

### CSS (Tailwind)
```bash
yarn build:css
```

### JavaScript (esbuild)
```bash
yarn build
```

### Both
```bash
yarn build:css && yarn build
```

## Monitoring and Maintenance

### View Logs
```bash
# Local
tail -f log/development.log

# Production (KAMAL)
bin/kamal logs
```

### Database Console
```bash
# Local
bin/rails dbconsole

# Production (KAMAL)
bin/kamal app exec --interactive --reuse "bin/rails dbconsole"
```

### Rails Console
```bash
# Local
bin/rails console

# Production (KAMAL)
bin/kamal app exec --interactive --reuse "bin/rails console"
```

## Troubleshooting

### Common Issues

1. **Assets not loading**:
   - Ensure assets are built: `yarn build:css && yarn build`
   - Check asset paths in browser dev tools

2. **Database errors**:
   - Run migrations: `bin/rails db:migrate`
   - Check database configuration

3. **KAMAL deployment fails**:
   - Verify Docker is running
   - Check server SSH access
   - Validate `config/deploy.yml` configuration

### Debug Mode

For debugging, you can run in debug mode:

```bash
RAILS_LOG_LEVEL=debug bin/rails server
```

## Performance Optimization

### Production Settings

1. **Enable caching**:
   ```bash
   RAILS_ENV=production bin/rails assets:precompile
   ```

2. **Database optimization**:
   - Consider using PostgreSQL for production
   - Enable database connection pooling

3. **Asset optimization**:
   - Assets are automatically minified
   - CDN integration available through KAMAL

## Security Considerations

1. **Environment variables**: Never commit secrets to version control
2. **HTTPS**: Always use SSL in production
3. **Database**: Use strong passwords and limit access
4. **Updates**: Keep dependencies updated regularly

## Backup and Recovery

### Database Backup
```bash
# Local
bin/rails db:dump

# Production (KAMAL)
bin/kamal app exec --interactive --reuse "bin/rails db:dump"
```

### Application Backup
```bash
# Backup the entire application
tar -czf floating-clock-backup-$(date +%Y%m%d).tar.gz .
```

## Support

For deployment issues:
1. Check the logs: `bin/kamal logs`
2. Verify configuration in `config/deploy.yml`
3. Ensure all prerequisites are met
4. Check the [KAMAL documentation](https://kamal-deploy.org/)
