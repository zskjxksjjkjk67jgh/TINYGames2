# Tiny Games — Local Run Instructions

This folder contains a simple static site (`index.html`, `styles.css`, `script.js`) branded as "Tiny Games".

Required step (one-time):
- Save the attached Tiny Games logo as `logo.gif` into this folder:

  `C:\Users\zacdi\Downloads\Psxr\logo.gif`

Quick ways to view the site locally:

- Option A — Open directly in your browser (quickest):

  1. Open PowerShell and run:

```powershell
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
Start-Process .\index.html
```

- Option B — Serve over HTTP (recommended for correct relative loading):

  If you have Python installed (3.x):

```powershell
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
python -m http.server 8000
# Then open http://localhost:8000 in your browser
```

- Option C — Use the provided helper script `serve.ps1` (tries Python, falls back to opening file):

```powershell
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
.\serve.ps1
```

Notes and troubleshooting:
- Make sure `logo.gif` exists in the folder. If you prefer a static PNG, name it `logo.png` and update `index.html` accordingly (I can do that for you).
- If the layout looks off, clear the browser cache or open in an incognito/private window.
- If you want a local development server with live reload, I can add a minimal Node-based dev server or recommend tools.

Want me to also:

Tell me which one and I'll implement it.

Optional: Build-time group metadata (recommended)
------------------------------------------------
To avoid client-side CORS issues and make group data static (better for SEO and speed), you can run a build script that fetches Roblox group metadata and writes `groups-data.json`.

Steps:

1. Install Node dependencies (one-time):

```powershell
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
npm install
```

2. Run the build to fetch group data:

```powershell
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
npm run build-groups
```

This writes `groups-data.json` into the project. The site will automatically use it (no further changes required). If `groups-data.json` is not present, the site will fallback to live client-side fetches.

If you'd like, I can also add a one-shot script to fully regenerate `groups.html` at build time instead of using the client fallback.

Deploying to your VPS
---------------------
I added a helper script `deploy-to-vps.ps1` in the project root to upload the site to your VPS and deploy it into a chosen remote path. The script compresses the site, uploads the archive to `/tmp` on the VPS, unpacks it, and rsyncs the files into the final directory.

Before you run the deploy script, make sure:

- You have SSH access to the VPS and the remote account has `sudo` privileges if you plan to deploy to system paths (like `/var/www/...`).
- `scp` and `ssh` are available on your Windows machine (Windows 10+ has OpenSSH client built-in). If you use PuTTY's `pscp.exe`, the script will use it automatically when present.

Example usage (passwordless SSH key):

```powershell
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
.\deploy-to-vps.ps1 -Host 38.242.250.61 -User myuser -RemotePath /var/www/tiny-games -KeyPath C:\Users\zacdi\.ssh\id_rsa
```

Or (you will be prompted for a password by scp/ssh):

```powershell
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
.\deploy-to-vps.ps1 -Host 38.242.250.61 -User myuser -RemotePath /var/www/tiny-games
```

Server (VPS) recommended setup (Ubuntu/Debian example)

1. SSH into VPS:

```bash
ssh myuser@38.242.250.61
```

2. Install Nginx and unzip (if not already):

```bash
sudo apt update
sudo apt install -y nginx unzip
```

3. Create a site directory (the deploy script will also create it), example:

```bash
sudo mkdir -p /var/www/tiny-games
sudo chown -R $USER:www-data /var/www/tiny-games
```

4. (Optional) Create a simple Nginx site config at `/etc/nginx/sites-available/tiny-games` and symlink to `sites-enabled`:

```
server {
  listen 80;
  server_name your.domain.com 38.242.250.61;
  root /var/www/tiny-games;
  index index.html;

  location / {
    try_files $uri $uri/ =404;
  }
}

```

Then enable and test nginx:

```bash
sudo ln -s /etc/nginx/sites-available/tiny-games /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

5. (Optional) Secure with Let's Encrypt using certbot (if you have a domain):

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your.domain.com
```

Important notes
- The deploy script assumes `sudo` is available on the remote server and `www-data` is the web user. If your server uses a different user, edit the script or change the chown line.
- If your VPS runs a different Linux distro, package manager or webserver, let me know and I can adapt the instructions.

Contabo-specific notes
----------------------
If your VPS is hosted at Contabo (https://my.contabo.com) the following tips are helpful:

- Retrieve your server information: log in to the Contabo control panel, open your VPS instance and note the public IP (e.g. `38.242.250.61`) and the default SSH user (often `root`) or any extra user you created.
- SSH keys: Contabo lets you add SSH keys to the server during provisioning or via the control panel. If you can add an SSH public key there, prefer that over password login for security. Then use the matching private key locally with `-KeyPath` when running `deploy-to-vps.ps1`.
- Initial login: Contabo may email you a root password for first login. After you SSH in, create a non-root sudo user and disable root login if you want stronger security:

```bash
ssh root@38.242.250.61
adduser deployuser
usermod -aG sudo deployuser
# (then copy your SSH key to ~/.ssh/authorized_keys for deployuser and disable root SSH if desired)
```

- Firewall: enable and allow SSH/HTTP/HTTPS ports. Example with UFW:

```bash
sudo apt install ufw -y
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

- Disk and backups: Contabo VPSes come with varying disk sizes. Make sure you have enough disk space for uploads and that you configure backups in the Contabo control panel if you need them.

- Reboot and console access: If you ever lose SSH access, use the Contabo control panel web console to access the instance for recovery steps.