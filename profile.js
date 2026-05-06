const { getLocalSession, getSessionHeaders } = require("../../utils/auth");
const { request } = require("../../utils/request");

Page({
  data: {
    profileId: null,
    name: "",
    genderOptions: ["unknown", "male", "female"],
    genderIndex: 0,
    birthDate: "2000-01-01",
    birthTime: "12:00",
    birthCity: "",
    latitude: "",
    longitude: "",
    timezone: "",
    isTimeKnown: true,
    saving: false,
    resolving: false,
    calculating: false,
    previewGenerating: false,
    fullGenerating: false,
    creatingOrder: false,
    paying: false,
    mockingPay: false,
    loading: false,
    loadedText: "",
    chartSummary: {
      sunSign: "",
      moonSign: "",
      ascendant: "",
      confidenceLevel: "",
      summaryTags: [],
      summaryTagsText: ""
    },
    previewReport: {
      reportId: null,
      sunSign: "",
      moonSign: "",
      ascendant: "",
      summaryTagsText: "",
      personalitySummary: "",
      loveStyleSummary: "",
      workStyleSummary: ""
    },
    fullReport: {
      reportId: null,
      hasContent: false,
      reportTitle: "",
      sunSign: "",
      moonSign: "",
      ascendant: "",
      summaryTagsText: "",
      corePersonality: "",
      emotionalPattern: "",
      relationshipNeeds: "",
      workStyle: "",
      moneyPattern: "",
      growthAdvice: ""
    },
    fullReportAccess: {
      reportExists: false,
      unlocked: false,
      payStatus: "-",
      latestOrderStatus: "-",
      latestOrderId: null,
      latestOrderAmount: "",
      latestOrderCurrency: ""
    }
  },

  onLoad() {
    this.loadLatestProfile();
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },

  onGenderChange(e) {
    this.setData({ genderIndex: Number(e.detail.value) });
  },

  onDateChange(e) {
    this.setData({ birthDate: e.detail.value });
  },

  onTimeChange(e) {
    this.setData({ birthTime: e.detail.value });
  },

  onCityInput(e) {
    this.setData({ birthCity: e.detail.value });
  },

  onTimeKnownChange(e) {
    this.setData({ isTimeKnown: e.detail.value });
  },

  async loadLatestProfile() {
    const session = getLocalSession();
    if (!session) {
      this.setData({ loadedText: "Please login from index page first" });
      return;
    }

    this.setData({ loading: true, loadedText: "" });

    try {
      const resp = await request({
        url: "/api/v1/profile/me/latest",
        method: "GET",
        header: getSessionHeaders()
      });

      const profile = resp && resp.data ? resp.data.profile : null;
      if (!profile) {
        this.applyPreviewReport(null);
        this.applyFullReport(null);
        this.applyFullReportAccess(null);
        this.setData({
          loading: false,
          loadedText: "No profile yet, please fill and save"
        });
        return;
      }

      this.applyProfileToForm(profile, "Latest profile loaded");
      await this.loadPreviewReport(profile.id);
      await this.loadFullReport(profile.id);
      await this.loadFullReportAccess(profile.id);
    } catch (err) {
      this.setData({ loading: false, loadedText: "Failed to load profile" });
    }
  },

  applyProfileToForm(profile, loadedText = "") {
    const genderIndex = this.data.genderOptions.indexOf(profile.gender);
    const chartJson = profile.chart_json || null;

    this.setData({
      loading: false,
      profileId: profile.id,
      name: profile.name || "",
      genderIndex: genderIndex >= 0 ? genderIndex : 0,
      birthDate: profile.birth_date,
      birthTime: profile.birth_time ? profile.birth_time.slice(0, 5) : "12:00",
      birthCity: profile.birth_city || "",
      latitude: profile.latitude != null ? String(profile.latitude) : "",
      longitude: profile.longitude != null ? String(profile.longitude) : "",
      timezone: profile.timezone || "",
      isTimeKnown: profile.is_time_known,
      loadedText,
      chartSummary: {
        sunSign: chartJson ? chartJson.sun_sign || "" : "",
        moonSign: chartJson ? chartJson.moon_sign || "" : "",
        ascendant: chartJson ? chartJson.ascendant || "" : "",
        confidenceLevel: chartJson ? chartJson.confidence_level || "" : "",
        summaryTags: chartJson && Array.isArray(chartJson.summary_tags) ? chartJson.summary_tags : [],
        summaryTagsText:
          chartJson && Array.isArray(chartJson.summary_tags) ? chartJson.summary_tags.join(", ") : ""
      }
    });
  },

  applyPreviewReport(report) {
    if (!report || !report.preview_json) {
      this.setData({
        previewReport: {
          reportId: null,
          sunSign: "",
          moonSign: "",
          ascendant: "",
          summaryTagsText: "",
          personalitySummary: "",
          loveStyleSummary: "",
          workStyleSummary: ""
        }
      });
      return;
    }

    const preview = report.preview_json;
    const tags = Array.isArray(preview.summary_tags) ? preview.summary_tags : [];

    this.setData({
      previewReport: {
        reportId: report.report_id,
        sunSign: preview.sun_sign || "",
        moonSign: preview.moon_sign || "",
        ascendant: preview.ascendant || "",
        summaryTagsText: tags.join(", "),
        personalitySummary: preview.personality_summary || "",
        loveStyleSummary: preview.love_style_summary || "",
        workStyleSummary: preview.work_style_summary || ""
      }
    });
  },

  applyFullReport(report) {
    if (!report) {
      this.setData({
        fullReport: {
          reportId: null,
          hasContent: false,
          reportTitle: "",
          sunSign: "",
          moonSign: "",
          ascendant: "",
          summaryTagsText: "",
          corePersonality: "",
          emotionalPattern: "",
          relationshipNeeds: "",
          workStyle: "",
          moneyPattern: "",
          growthAdvice: ""
        }
      });
      return;
    }

    if (!report.full_json) {
      this.setData({
        fullReport: {
          reportId: report.report_id,
          hasContent: false,
          reportTitle: "",
          sunSign: "",
          moonSign: "",
          ascendant: "",
          summaryTagsText: "",
          corePersonality: "",
          emotionalPattern: "",
          relationshipNeeds: "",
          workStyle: "",
          moneyPattern: "",
          growthAdvice: ""
        }
      });
      return;
    }

    const full = report.full_json;
    const tags = Array.isArray(full.summary_tags) ? full.summary_tags : [];

    this.setData({
      fullReport: {
        reportId: report.report_id,
        hasContent: true,
        reportTitle: full.report_title || "",
        sunSign: full.sun_sign || "",
        moonSign: full.moon_sign || "",
        ascendant: full.ascendant || "",
        summaryTagsText: tags.join(", "),
        corePersonality: full.core_personality || "",
        emotionalPattern: full.emotional_pattern || "",
        relationshipNeeds: full.relationship_needs || "",
        workStyle: full.work_style || "",
        moneyPattern: full.money_pattern || "",
        growthAdvice: full.growth_advice || ""
      }
    });
  },

  applyFullReportAccess(access) {
    if (!access) {
      this.setData({
        fullReportAccess: {
          reportExists: false,
          unlocked: false,
          payStatus: "-",
          latestOrderStatus: "-",
          latestOrderId: null,
          latestOrderAmount: "",
          latestOrderCurrency: ""
        }
      });
      return;
    }

    this.setData({
      fullReportAccess: {
        reportExists: !!access.report_exists,
        unlocked: !!access.unlocked,
        payStatus: access.pay_status || "-",
        latestOrderStatus: access.latest_order_status || "-",
        latestOrderId: access.latest_order_id || null,
        latestOrderAmount:
          access.latest_order_amount !== undefined && access.latest_order_amount !== null
            ? String(access.latest_order_amount)
            : "",
        latestOrderCurrency: access.latest_order_currency || ""
      }
    });
  },

  async loadPreviewReport(profileId) {
    try {
      const resp = await request({
        url: `/api/v1/profile/${profileId}/preview-report`,
        method: "GET",
        header: getSessionHeaders()
      });
      const report = resp && resp.data ? resp.data.report : null;
      this.applyPreviewReport(report);
    } catch (err) {
      this.applyPreviewReport(null);
    }
  },

  async loadFullReport(profileId) {
    try {
      const resp = await request({
        url: `/api/v1/profile/${profileId}/full-report`,
        method: "GET",
        header: getSessionHeaders()
      });
      const payload = resp && resp.data ? resp.data : null;
      const report = payload ? payload.report : null;
      this.applyFullReport(report);
      if (payload) {
        this.setData({
          fullReportAccess: {
            reportExists: !!report,
            unlocked: !!payload.unlocked,
            payStatus: payload.pay_status || this.data.fullReportAccess.payStatus || "-",
            latestOrderStatus: payload.latest_order_status || this.data.fullReportAccess.latestOrderStatus || "-",
            latestOrderId: this.data.fullReportAccess.latestOrderId,
            latestOrderAmount: this.data.fullReportAccess.latestOrderAmount,
            latestOrderCurrency: this.data.fullReportAccess.latestOrderCurrency
          }
        });
      }
    } catch (err) {
      this.applyFullReport(null);
    }
  },

  async loadFullReportAccess(profileId) {
    try {
      const resp = await request({
        url: `/api/v1/profile/${profileId}/full-report-access`,
        method: "GET",
        header: getSessionHeaders()
      });
      const access = resp && resp.data ? resp.data : null;
      this.applyFullReportAccess(access);
    } catch (err) {
      this.applyFullReportAccess(null);
    }
  },

  async onSave() {
    const session = getLocalSession();
    if (!session) {
      wx.showToast({ title: "Please login first", icon: "none" });
      return;
    }

    const payload = {
      name: this.data.name,
      gender: this.data.genderOptions[this.data.genderIndex],
      birth_date: this.data.birthDate,
      birth_time: this.data.isTimeKnown ? `${this.data.birthTime}:00` : null,
      birth_city: this.data.birthCity,
      latitude: this.data.latitude ? this.data.latitude : null,
      longitude: this.data.longitude ? this.data.longitude : null,
      timezone: this.data.timezone,
      is_time_known: this.data.isTimeKnown
    };

    this.setData({ saving: true });

    try {
      let resp;
      if (this.data.profileId) {
        resp = await request({
          url: `/api/v1/profile/${this.data.profileId}`,
          method: "PUT",
          data: payload,
          header: getSessionHeaders()
        });
      } else {
        resp = await request({
          url: "/api/v1/profile",
          method: "POST",
          data: payload,
          header: getSessionHeaders()
        });
      }

      const profile = resp.data;
      this.applyProfileToForm(profile, "Profile saved");
      this.setData({ saving: false });
      wx.showToast({ title: "Saved", icon: "success" });
    } catch (err) {
      this.setData({ saving: false });
      wx.showToast({ title: "Save failed", icon: "none" });
    }
  },

  async onResolveLocation() {
    if (!this.data.profileId) {
      wx.showToast({ title: "Save profile first", icon: "none" });
      return;
    }

    if (!this.data.birthCity || !this.data.birthCity.trim()) {
      wx.showToast({ title: "Enter birth city first", icon: "none" });
      return;
    }

    this.setData({ resolving: true });

    try {
      const resp = await request({
        url: `/api/v1/profile/${this.data.profileId}/resolve-location`,
        method: "POST",
        header: getSessionHeaders()
      });

      const profile = resp.data;
      this.applyProfileToForm(profile, "Location resolved");
      this.setData({ resolving: false });
      wx.showToast({ title: "Resolved", icon: "success" });
    } catch (err) {
      this.setData({ resolving: false });
      wx.showToast({ title: "Resolve failed", icon: "none" });
    }
  },

  async onCalculateChart() {
    if (!this.data.profileId) {
      wx.showToast({ title: "Save profile first", icon: "none" });
      return;
    }

    if (!this.data.latitude || !this.data.longitude || !this.data.timezone) {
      wx.showToast({ title: "Resolve location first", icon: "none" });
      return;
    }

    this.setData({ calculating: true });

    try {
      const resp = await request({
        url: `/api/v1/profile/${this.data.profileId}/calculate-chart`,
        method: "POST",
        header: getSessionHeaders()
      });

      const data = resp.data;
      this.setData({
        calculating: false,
        loadedText: "Chart calculated",
        chartSummary: {
          sunSign: data.sun_sign || "",
          moonSign: data.moon_sign || "",
          ascendant: data.ascendant || "",
          confidenceLevel: data.confidence_level || "",
          summaryTags: Array.isArray(data.summary_tags) ? data.summary_tags : [],
          summaryTagsText: Array.isArray(data.summary_tags) ? data.summary_tags.join(", ") : ""
        }
      });
      wx.showToast({ title: "Calculated", icon: "success" });
    } catch (err) {
      this.setData({ calculating: false });
      wx.showToast({ title: "Calculate failed", icon: "none" });
    }
  },

  async onGeneratePreviewReport() {
    if (!this.data.profileId) {
      wx.showToast({ title: "Save profile first", icon: "none" });
      return;
    }

    if (!this.data.chartSummary.sunSign) {
      wx.showToast({ title: "Calculate chart first", icon: "none" });
      return;
    }

    this.setData({ previewGenerating: true });

    try {
      const resp = await request({
        url: `/api/v1/profile/${this.data.profileId}/generate-preview-report`,
        method: "POST",
        header: getSessionHeaders()
      });

      this.applyPreviewReport(resp.data);
      this.setData({ previewGenerating: false, loadedText: "Preview report generated" });
      wx.showToast({ title: "Generated", icon: "success" });
    } catch (err) {
      this.setData({ previewGenerating: false });
      wx.showToast({ title: "Generate failed", icon: "none" });
    }
  },

  async onGenerateFullReport() {
    if (!this.data.profileId) {
      wx.showToast({ title: "Save profile first", icon: "none" });
      return;
    }

    if (!this.data.chartSummary.sunSign) {
      wx.showToast({ title: "Calculate chart first", icon: "none" });
      return;
    }

    this.setData({ fullGenerating: true });

    try {
      const resp = await request({
        url: `/api/v1/profile/${this.data.profileId}/generate-full-report`,
        method: "POST",
        header: getSessionHeaders()
      });

      this.applyFullReport(resp.data);
      await this.loadFullReportAccess(this.data.profileId);
      this.setData({ fullGenerating: false, loadedText: "Full report generated" });
      wx.showToast({ title: "Generated", icon: "success" });
    } catch (err) {
      this.setData({ fullGenerating: false });
      wx.showToast({ title: "Generate failed", icon: "none" });
    }
  },

  async onCreateFullOrder() {
    if (!this.data.profileId) {
      wx.showToast({ title: "Save profile first", icon: "none" });
      return;
    }

    if (!this.data.fullReport.reportId) {
      wx.showToast({ title: "Generate full report first", icon: "none" });
      return;
    }

    this.setData({ creatingOrder: true });
    try {
      const resp = await request({
        url: "/api/v1/orders/natal-full",
        method: "POST",
        data: {
          profile_id: this.data.profileId
        },
        header: getSessionHeaders()
      });

      const order = resp.data || {};
      this.applyFullReportAccess({
        report_exists: true,
        unlocked: false,
        pay_status: this.data.fullReportAccess.payStatus === "paid" ? "paid" : "unpaid",
        latest_order_status: order.status || "pending",
        latest_order_id: order.order_id || null,
        latest_order_amount: order.amount || "",
        latest_order_currency: order.currency || ""
      });
      await this.loadFullReportAccess(this.data.profileId);
      this.setData({ creatingOrder: false, loadedText: "Order created" });
      wx.showToast({ title: "Order created", icon: "success" });
    } catch (err) {
      this.setData({ creatingOrder: false });
      wx.showToast({ title: "Order failed", icon: "none" });
    }
  },

  async onPayUnlock() {
    if (!this.data.profileId) {
      wx.showToast({ title: "Save profile first", icon: "none" });
      return;
    }

    if (!this.data.fullReportAccess.reportExists) {
      wx.showToast({ title: "Generate full report first", icon: "none" });
      return;
    }

    this.setData({ paying: true });
    try {
      let orderId = this.data.fullReportAccess.latestOrderId;
      if (!orderId) {
        const orderResp = await request({
          url: "/api/v1/orders/natal-full",
          method: "POST",
          data: {
            profile_id: this.data.profileId
          },
          header: getSessionHeaders()
        });
        orderId = orderResp && orderResp.data ? orderResp.data.order_id : null;
      }

      if (!orderId) {
        throw new Error("missing order_id");
      }

      const payResp = await request({
        url: `/api/v1/orders/${orderId}/create-wechat-pay`,
        method: "POST",
        header: getSessionHeaders()
      });
      const payData = payResp && payResp.data ? payResp.data : null;
      if (!payData) {
        throw new Error("missing pay data");
      }

      if (!payData.is_real_pay) {
        this.setData({ paying: false, loadedText: payData.message || "Real pay is disabled in backend config" });
        wx.showToast({ title: "Dev mode payment", icon: "none" });
        await this.loadFullReportAccess(this.data.profileId);
        return;
      }

      await new Promise((resolve, reject) => {
        wx.requestPayment({
          timeStamp: payData.timeStamp,
          nonceStr: payData.nonceStr,
          package: payData.package,
          signType: payData.signType,
          paySign: payData.paySign,
          success: () => resolve(true),
          fail: (err) => reject(err)
        });
      });

      await this.loadFullReportAccess(this.data.profileId);
      await this.loadFullReport(this.data.profileId);
      this.setData({ paying: false, loadedText: "Payment submitted, waiting backend notify confirmation" });
      wx.showToast({ title: "Payment success", icon: "success" });
    } catch (err) {
      const msg = err && err.errMsg ? String(err.errMsg) : "";
      this.setData({ paying: false });
      if (msg.includes("cancel")) {
        wx.showToast({ title: "Payment canceled", icon: "none" });
      } else {
        wx.showToast({ title: "Payment failed", icon: "none" });
      }
    }
  },

  async onMockPay() {
    const orderId = this.data.fullReportAccess.latestOrderId;
    if (!orderId) {
      wx.showToast({ title: "Create order first", icon: "none" });
      return;
    }

    this.setData({ mockingPay: true });
    try {
      await request({
        url: `/api/v1/orders/${orderId}/mock-pay`,
        method: "POST",
        header: getSessionHeaders()
      });
      await this.loadFullReportAccess(this.data.profileId);
      await this.loadFullReport(this.data.profileId);
      this.setData({ mockingPay: false, loadedText: "Mock pay success" });
      wx.showToast({ title: "Paid", icon: "success" });
    } catch (err) {
      this.setData({ mockingPay: false });
      wx.showToast({ title: "Mock pay failed", icon: "none" });
    }
  }
});
