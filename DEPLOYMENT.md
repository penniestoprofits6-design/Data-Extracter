# Deployment Guide

This guide covers deployment to various hosting platforms including Netlify, Vercel, and WordPress.

## 🚀 Quick Deployment

### Netlify (Recommended)

1. **Fork/Clone the repository**
   ```bash
   git clone https://github.com/yourusername/data-extractor-pro.git
   cd data-extractor-pro
   ```

2. **Connect to Netlify**
   - Go to [Netlify](https://netlify.com)
   - Click "New site from Git"
   - Connect your GitHub account
   - Select the repository

3. **Configure build settings**
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Node version: 18

4. **Set environment variables**
   - Go to Site settings > Environment variables
   - Add the following variables:
     ```
     VITE_GEMINI_API_KEY=your_gemini_api_key_here
     VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
     ```

5. **Deploy**
   - Netlify will automatically deploy on every push to main branch
   - Your site will be available at `https://your-site-name.netlify.app`

### Vercel

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Deploy**
   ```bash
   vercel
   ```

3. **Configure environment variables**
   - Go to Vercel dashboard
   - Select your project
   - Go to Settings > Environment Variables
   - Add the required variables

### WordPress Integration

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Upload to WordPress**
   - Upload the contents of the `dist` folder to your WordPress hosting
   - Place files in a subdirectory like `/wp-content/uploads/data-extractor/`

3. **Create a page**
   - Create a new page in WordPress
   - Add this HTML to embed the tool:
   ```html
   <iframe 
     src="/wp-content/uploads/data-extractor/index.html" 
     width="100%" 
     height="800px" 
     frameborder="0"
     style="border: none; width: 100%; height: 800px;">
   </iframe>
   ```

4. **Configure CORS (if needed)**
   - Add to your `.htaccess` file:
   ```apache
   Header always set Access-Control-Allow-Origin "*"
   Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS"
   Header always set Access-Control-Allow-Headers "Content-Type"
   ```

## 🔧 Environment Setup

### Required Environment Variables

Create a `.env` file in the root directory:

```env
# Google Gemini API Key
# Get from: https://makersuite.google.com/app/apikey
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Google OAuth Client ID
# Get from: https://console.cloud.google.com/apis/credentials
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
```

### Google Cloud Setup

1. **Create a Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project

2. **Enable APIs**
   ```bash
   # Enable Google Sheets API
   gcloud services enable sheets.googleapis.com
   
   # Enable Google Drive API
   gcloud services enable drive.googleapis.com
   
   # Enable Gemini API
   gcloud services enable generativelanguage.googleapis.com
   ```

3. **Create API Key**
   - Go to APIs & Services > Credentials
   - Click "Create Credentials" > "API Key"
   - Copy the API key

4. **Create OAuth Client ID**
   - Go to APIs & Services > Credentials
   - Click "Create Credentials" > "OAuth 2.0 Client IDs"
   - Application type: Web application
   - Authorized JavaScript origins:
     - `http://localhost:3000` (for development)
     - `https://yourdomain.com` (for production)
   - Authorized redirect URIs:
     - `http://localhost:3000` (for development)
     - `https://yourdomain.com` (for production)

5. **Configure OAuth Consent Screen**
   - Go to APIs & Services > OAuth consent screen
   - Add your domain to authorized domains
   - Add scopes:
     - `https://www.googleapis.com/auth/drive.readonly`
     - `https://www.googleapis.com/auth/spreadsheets`

## 🌐 Domain Configuration

### Custom Domain Setup

1. **Add custom domain in hosting platform**
   - Netlify: Site settings > Domain management
   - Vercel: Project settings > Domains

2. **Update Google OAuth settings**
   - Add your custom domain to authorized origins
   - Update redirect URIs

3. **SSL Certificate**
   - Most platforms provide automatic SSL
   - Ensure HTTPS is enabled

### Subdomain Setup

For subdomain deployment (e.g., `data-extractor.yourdomain.com`):

1. **Create subdomain**
   - Add CNAME record pointing to your hosting platform
   - Netlify: `your-site-name.netlify.app`
   - Vercel: `your-project.vercel.app`

2. **Update OAuth settings**
   - Add subdomain to authorized origins
   - Update redirect URIs

## 🔒 Security Considerations

### Environment Variables
- Never commit `.env` files to version control
- Use platform-specific environment variable management
- Rotate API keys regularly

### CORS Configuration
- Configure proper CORS headers for API calls
- Restrict origins to your domain only

### Content Security Policy
- The `netlify.toml` includes a CSP header
- Adjust based on your specific needs

### HTTPS
- Always use HTTPS in production
- Redirect HTTP to HTTPS

## 📊 Performance Optimization

### Build Optimization
- Code splitting is enabled
- Assets are optimized automatically
- Gzip compression is enabled

### Caching
- Static assets are cached for 1 year
- API responses are not cached
- Service worker for offline functionality

### Monitoring
- Set up error tracking (Sentry, LogRocket)
- Monitor API usage and costs
- Set up uptime monitoring

## 🚨 Troubleshooting

### Common Issues

1. **API Key Issues**
   - Ensure API key is correct
   - Check if APIs are enabled
   - Verify billing is set up

2. **OAuth Issues**
   - Check authorized origins
   - Verify redirect URIs
   - Ensure HTTPS in production

3. **Build Failures**
   - Check Node.js version (18+)
   - Verify all dependencies are installed
   - Check for TypeScript errors

4. **CORS Issues**
   - Verify domain is in authorized origins
   - Check CSP headers
   - Ensure proper CORS configuration

### Debug Mode

Enable debug mode by adding to `.env`:
```env
VITE_DEBUG=true
```

This will show additional console logs for troubleshooting.

## 📈 Analytics and Monitoring

### Google Analytics
Add to `index.html`:
```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_MEASUREMENT_ID"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'GA_MEASUREMENT_ID');
</script>
```

### Error Tracking
Consider adding Sentry or LogRocket for error tracking in production.

## 🔄 Continuous Deployment

### GitHub Actions (Optional)

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to Netlify
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: nwtgck/actions-netlify@v1.2
        with:
          publish-dir: './dist'
          production-branch: main
          github-token: ${{ secrets.GITHUB_TOKEN }}
          deploy-message: "Deploy from GitHub Actions"
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

## 📞 Support

For deployment issues:
1. Check the troubleshooting section above
2. Review platform-specific documentation
3. Open an issue on GitHub
4. Check the logs in your hosting platform dashboard 