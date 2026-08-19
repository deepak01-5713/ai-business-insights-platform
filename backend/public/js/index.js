document.addEventListener('DOMContentLoaded', async () => {
  // 1. Mobile Hamburger Menu Toggle
  const mobileMenuToggle = document.getElementById('mobileMenuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const menuIcon = document.getElementById('menuIcon');

  if (mobileMenuToggle && mobileDrawer) {
    mobileMenuToggle.addEventListener('click', () => {
      mobileDrawer.classList.toggle('hidden');
      const isHidden = mobileDrawer.classList.contains('hidden');
      if (menuIcon) {
        menuIcon.textContent = isHidden ? 'menu' : 'close';
      }
    });

    // Close mobile drawer on link click
    ['mobileLinkProduct', 'mobileLinkFeatures', 'mobileLinkHow'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => {
        mobileDrawer.classList.add('hidden');
        if (menuIcon) menuIcon.textContent = 'menu';
      });
    });
  }

  // 2. Scroll Reveal IntersectionObserver
  const revealElements = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealElements.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target); // Reveal only once
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    });

    revealElements.forEach((el) => {
      observer.observe(el);
    });
  } else {
    // Fallback if IntersectionObserver is not supported
    revealElements.forEach((el) => el.classList.add('active'));
  }

  // 3. Auth Check and Dynamic Navbar/Preview State
  const token = localStorage.getItem('token');
  
  if (token) {
    try {
      // Verify token with backend
      const user = await window.ArchitectAPI.getMe();
      if (user) {
        setupAuthenticatedUI(user.name);
        await loadActiveDatasetPreview();
      }
    } catch (err) {
      console.warn('Session expired or invalid, continuing in guest mode.', err);
      // Clean invalid token
      localStorage.removeItem('token');
    }
  }

  // Helper to format values similar to the ones in auth.js
  function formatCurrency(value) {
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}k`;
    return `$${Number(value).toFixed(0)}`;
  }

  function setupAuthenticatedUI(userName) {
    // Update Desktop Nav Container
    const desktopNavContainer = document.getElementById('authNavContainer');
    if (desktopNavContainer) {
      desktopNavContainer.innerHTML = `
        <a class="text-sm font-headline font-bold text-primary hover:text-primary/80 transition-colors" href="/dashboard.html">Dashboard</a>
        <button class="bg-surface-container hover:bg-surface-container-high text-on-surface px-5 py-2.5 rounded-xl font-headline font-bold text-xs uppercase tracking-[0.1em] border border-outline-variant/10 transition-all hover:scale-[1.02]" id="navLogoutBtn">Logout</button>
      `;
      document.getElementById('navLogoutBtn')?.addEventListener('click', () => {
        window.ArchitectAPI.logout();
      });
    }

    // Update Mobile Nav Container
    const mobileAuthNavContainer = document.getElementById('mobileAuthNavContainer');
    if (mobileAuthNavContainer) {
      mobileAuthNavContainer.innerHTML = `
        <a class="text-center text-sm font-headline font-bold text-primary py-2.5 rounded-xl bg-surface-container" href="/dashboard.html">Dashboard</a>
        <button class="text-center bg-surface-container text-on-surface py-3 rounded-xl font-headline font-bold text-xs uppercase tracking-[0.1em] border border-outline-variant/10" id="mobileNavLogoutBtn">Logout</button>
      `;
      document.getElementById('mobileNavLogoutBtn')?.addEventListener('click', () => {
        window.ArchitectAPI.logout();
      });
    }

    // Update Hero CTAs
    const heroPrimary = document.getElementById('heroPrimaryCTA');
    const heroSecondary = document.getElementById('heroSecondaryCTA');
    const finalCTA = document.getElementById('finalCTA');

    if (heroPrimary) {
      heroPrimary.textContent = 'Go to Dashboard';
      heroPrimary.setAttribute('href', '/dashboard.html');
    }
    if (heroSecondary) {
      heroSecondary.textContent = 'Upload Dataset';
      heroSecondary.setAttribute('href', '/upload.html');
    }
    if (finalCTA) {
      finalCTA.textContent = 'Analyze Your Data';
      finalCTA.setAttribute('href', '/upload.html');
    }

    // Update platform state badge
    const stateBadge = document.getElementById('platformState');
    if (stateBadge) {
      stateBadge.textContent = `Welcome Back, ${userName}`;
    }
  }

  async function loadActiveDatasetPreview() {
    try {
      const dashboard = await window.ArchitectAPI.getDashboard();
      
      if (dashboard && dashboard.has_dataset) {
        const { dataset, profile, dynamic_kpis, trend, ai_insight } = dashboard;
        
        // Update Dataset Info
        const nameEl = document.getElementById('previewDatasetName');
        const metaEl = document.getElementById('previewDatasetMeta');
        
        if (nameEl) nameEl.textContent = dataset.dataset_name;
        if (metaEl) {
          const dateStr = new Date(dataset.uploaded_at).toLocaleDateString();
          metaEl.textContent = `Active dataset · ${profile.row_count} rows · ${profile.column_count} cols · ${dateStr}`;
        }

        // Map and render the actual KPIs from dynamic KPIs
        const kpiSlots = [
          { val: 'previewRevenueVal', sub: 'previewRevenueSub', label: 'Revenue' },
          { val: 'previewProfitVal', sub: 'previewProfitSub', label: 'Profit' },
          { val: 'previewOrdersVal', sub: 'previewOrdersSub', label: 'Orders' },
          { val: 'previewMarginVal', sub: 'previewMarginSub', label: 'Profit Margin' }
        ];

        // Let's populate slots with whatever is found in dynamic_kpis or fallback values
        kpiSlots.forEach((slot, index) => {
          const valEl = document.getElementById(slot.val);
          const subEl = document.getElementById(slot.sub);
          const kpi = dynamic_kpis[index];

          if (kpi) {
            if (valEl) valEl.textContent = kpi.value;
            // Get KPI label
            const labelSpan = valEl.parentElement?.querySelector('span');
            if (labelSpan) labelSpan.textContent = kpi.label;
            if (subEl) {
              subEl.textContent = kpi.sublabel;
              subEl.className = "text-[9px] text-primary font-bold mt-1";
            }
          } else {
            // Fill with a profile metadata fallback
            if (index === 3 && profile) {
              if (valEl) valEl.textContent = `${profile.row_count}`;
              const labelSpan = valEl.parentElement?.querySelector('span');
              if (labelSpan) labelSpan.textContent = "Row Count";
              if (subEl) subEl.textContent = "Records total";
            }
          }
        });

        // Populate Chart
        const chartBars = document.getElementById('previewChartBars');
        const chartTitle = document.getElementById('previewChartTitle');

        if (chartTitle && profile.trends?.[0]?.column) {
          chartTitle.textContent = `Trend · ${profile.trends[0].column}`;
        }

        if (chartBars && trend && trend.length > 0) {
          const maxVal = Math.max(...trend.map(t => t.value), 1);
          chartBars.innerHTML = trend.map((point) => {
            const pct = Math.max(8, Math.round((point.value / maxVal) * 100));
            return `
              <div class="flex-1 flex flex-col items-center gap-1 group min-w-0">
                <div class="w-full flex items-end justify-center h-[120px]">
                  <div class="w-full max-w-[24px] bg-gradient-to-t from-primary-container to-primary rounded-t-sm transition-all hover:brightness-110" 
                       style="height: ${pct}%" 
                       title="${point.value}"></div>
                </div>
                <span class="text-[8px] text-on-surface-variant truncate w-full text-center" title="${point.label}">${point.label}</span>
              </div>
            `;
          }).join('');
        }

        // Populate AI Insight text
        const insightTextEl = document.getElementById('previewInsightText');
        if (insightTextEl) {
          insightTextEl.textContent = ai_insight || profile.generated_insights?.[0]?.text || 'No anomalies detected in active dataset.';
        }
      }
    } catch (err) {
      console.error('Failed to load dynamic dataset preview:', err);
    }
  }
});
