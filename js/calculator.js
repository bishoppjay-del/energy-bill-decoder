(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function num(id) {
    var v = parseFloat($(id).value);
    return isFinite(v) ? v : 0;
  }
  function money(n) {
    if (!isFinite(n)) return "—";
    return "A$" + n.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function annualise(periodValue, days) {
    if (!days) return 0;
    return periodValue * (365 / days);
  }

  function planCost(prefix, usage, includeGst) {
    var peakR = num(prefix + "PeakRate");
    var offR = num(prefix + "OffRate");
    var shR = num(prefix + "ShRate");
    var clR = num(prefix + "ClRate");
    var supply = num(prefix + "Supply");
    var clSupply = num(prefix + "ClSupply");
    var fit = num(prefix + "Fit");
    var usageCharges = (usage.peak * peakR + usage.off * offR + usage.sh * shR + usage.cl * clR) / 100;
    var supplyCharges = (supply + clSupply) * 365;
    var credit = (usage.exp * fit) / 100;
    var gst = includeGst ? 0 : (usageCharges + supplyCharges) * 0.1;
    var annual = usageCharges + supplyCharges - credit + gst;
    return {
      name: ($(prefix + "Name").value || (prefix === "a" ? "Plan A" : "Plan B")).trim(),
      usageCharges: usageCharges,
      supplyCharges: supplyCharges,
      credit: credit,
      gst: gst,
      annual: annual
    };
  }

  function render() {
    var days = num("days");
    var err = $("calc-error");
    err.textContent = "";
    if (days <= 0) {
      err.textContent = "Enter the number of days the usage covers (for example 365 for a year, or 91 for a quarter).";
      $("results").hidden = true;
      return;
    }
    var usage = {
      peak: annualise(num("uPeak"), days),
      off: annualise(num("uOff"), days),
      sh: annualise(num("uSh"), days),
      cl: annualise(num("uCl"), days),
      exp: annualise(num("uExp"), days)
    };
    var includeGst = $("gstIncluded").checked;
    var a = planCost("a", usage, includeGst);
    var b = planCost("b", usage, includeGst);
    var diff = b.annual - a.annual;

    $("annUsage").textContent =
      "Annualised usage used in this comparison: peak " + usage.peak.toFixed(0) +
      " kWh, off-peak " + usage.off.toFixed(0) +
      " kWh, shoulder " + usage.sh.toFixed(0) +
      " kWh, controlled load " + usage.cl.toFixed(0) +
      " kWh, solar export " + usage.exp.toFixed(0) + " kWh.";

    $("nameA").textContent = a.name;
    $("nameB").textContent = b.name;
    function fill(row, key) {
      $(row + "A").textContent = money(a[key]);
      $(row + "B").textContent = money(b[key]);
    }
    fill("usage", "usageCharges");
    fill("supply", "supplyCharges");
    fill("credit", "credit");
    fill("gstAdd", "gst");
    fill("total", "annual");

    var diffEl = $("diffText");
    if (Math.abs(diff) < 0.005) {
      diffEl.textContent = "On these numbers, the two plans have the same estimated annual cost.";
    } else if (diff < 0) {
      diffEl.textContent = "On these numbers, " + b.name + " is about " + money(Math.abs(diff)) + " a year cheaper than " + a.name + ".";
    } else {
      diffEl.textContent = "On these numbers, " + a.name + " is about " + money(diff) + " a year cheaper than " + b.name + ".";
    }

    var flags = [];
    if (num("uCl") === 0 && (num("aClSupply") > 0 || num("bClSupply") > 0)) {
      flags.push("A controlled-load daily supply charge is included, but controlled-load usage is 0. That can be legitimate, but it is worth checking on the bill and with the retailer.");
    }
    if (num("aSupply") > 0 && num("bSupply") > 0 && Math.abs(num("aSupply") - num("bSupply")) >= 0.2) {
      flags.push("The daily supply charges differ by 20 cents or more. Over a year that adds up, even when usage rates look similar.");
    }
    var box = $("flags");
    box.innerHTML = "";
    flags.forEach(function (t) {
      var p = document.createElement("p");
      p.className = "flag";
      p.textContent = t;
      box.appendChild(p);
    });

    $("printedOn").textContent = new Date().toLocaleString("en-AU", { timeZone: "Australia/Brisbane", dateStyle: "long", timeStyle: "short" });
    $("results").hidden = false;
  }

  function wireBuyLinks() {
    document.querySelectorAll("[data-buy-url]").forEach(function (el) {
      var url = (el.getAttribute("data-buy-url") || "").trim();
      if (url && url !== "#" && url !== "ABOUT:BLANK") {
        el.setAttribute("href", url);
      } else {
        el.setAttribute("href", "#pack");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    wireBuyLinks();
    $("calc-form").addEventListener("submit", function (e) {
      e.preventDefault();
      render();
      $("results").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("print-btn").addEventListener("click", function () {
      if ($("results").hidden) render();
      window.print();
    });
    $("reset-btn").addEventListener("click", function () {
      $("results").hidden = true;
      $("calc-error").textContent = "";
    });
  });
})();
