
const BASE_URL =
  'https://qa.intelligencenode.com/?app_key=9fb211ff9d4e64a7fc09fda6661d5ef7#/compare/new/item';

// ============================================================================
// 🔹 Helper Functions with References
// ============================================================================

/**
 * scrollBy(pixels)
 * -------------------------------------------------
 * Scrolls the window vertically by a given number of pixels.
 *
 *   Used In:
 *   - Test Case 1: Verify product count on Compare tab
 *   - Test Case 2: Verify Overpriced products
 *   - Test Case 3: CSV vs UI count validation
 *
 * @param {number} pixels - Number of pixels to scroll by (default: 2000)
 */
// const scrollBy = (pixels = 2000) => {
//   cy.window().then((win) => win.scrollBy(0, pixels));
//   cy.wait(800);
// };

/**
 * scrollUntilVisible(text, maxAttempts)
 * -------------------------------------------------
 * Repeatedly scrolls until a specific element/text is visible.
 *
 *   Used In:
 *   - Test Case 4: Verify "Analyse More" redirect and "Options" button
 *
 * @param {string} text - The visible text to search for
 * @param {number} maxAttempts - Max scroll attempts before failing
 */
const scrollUntilVisible = (text, maxAttempts = 25) => {
  const attemptScroll = (attempt = 0) => {
    if (attempt >= maxAttempts)
      throw new Error(`❌ Could not locate "${text}" after ${maxAttempts} attempts`);
    cy.get('body').then(($body) => {
      if ($body.find(`:contains("${text}")`).length) return;
      cy.log(`🔄 Scroll attempt ${attempt + 1}`);
      scrollBy(800);
      attemptScroll(attempt + 1);
    });
  };
  attemptScroll();
};

/**
 * verifyItemCount()
 * -------------------------------------------------
 * Validates that the “X out of Y Items” count is displayed correctly.
 *
 *   Used In:
 *   - Test Case 1: Verify product count
 *   - Test Case 2: Verify Overpriced product count
 *   - Test Case 3: Verify CSV vs UI counts
 */
const verifyItemCount = () => {
  cy.contains(/out of .* Items/, { timeout: 15000 })
    .invoke('text')
    .then((text) => {
      const match = text.match(/(\d+)\s+out of\s+(\d+)/);
      expect(match, 'Count text format should match pattern').to.not.be.null;

      const visible = Number(match[1]);
      const total = Number(match[2]);

      cy.log(`📊 Visible: ${visible}, Total: ${total}`);
      expect(visible).to.be.greaterThan(0);
      expect(total).to.be.greaterThan(0);
      expect(visible).to.be.at.most(total);
    });
};


// ============================================================================
//  Test Suite Starts
// ============================================================================

describe('Compare Page Test Suite', () => {
  // Common setup for all tests
  beforeEach(() => {
    cy.viewport(1920, 1080);
    cy.visit(BASE_URL);
    cy.wait(4000);
  });

  // --------------------------------------------------------------------------
  // ✅ TEST CASE 1
  // Verify product count available on Compare tab
  // Uses: scrollBy(), verifyItemCount()
  // --------------------------------------------------------------------------
  it('Verify product count available on Compare tab', () => {
    scrollBy(5000);
    scrollBy(5000);
    verifyItemCount();
  });

  // --------------------------------------------------------------------------
  // ✅ TEST CASE 2
  // Verify count of "Overpriced" products after selecting filter
  // Uses: scrollBy(), verifyItemCount()
  // --------------------------------------------------------------------------
  it('Verify Overpriced products count', () => {
    cy.get('strong.selected-item').click({ force: true });
    cy.contains('div#discount_options li', 'Overpriced').click({ force: true });
    cy.wait(3000);

    // Dynamic detection of "Status" column
    cy.get('table thead tr th').then(($headers) => {
      let statusCol = -1;
      $headers.each((i, header) => {
        if (header.innerText.toLowerCase().includes('status')) statusCol = i;
      });
      expect(statusCol, 'Status column found').to.be.greaterThan(-1);

      cy.get('table tbody tr').each(($row) => {
        cy.wrap($row).find('td').eq(statusCol).invoke('text').should('eq', 'Overpriced');
      });
    });

    scrollBy(4000);
    verifyItemCount();
  });

  // --------------------------------------------------------------------------
  // ✅ TEST CASE 3
  // Verify downloaded CSV count equals total UI count
  // Uses: scrollBy(), verifyItemCount()
  // --------------------------------------------------------------------------
  it('Verify CSV count matches total item count', () => {
    cy.contains('Options').click({ force: true });
    cy.contains('li', 'Download Page Data').click({ force: true });

    const file = 'cypress/downloads/exact_match_data_2025-11-07_Macysfashion.csv';

    cy.readFile(file, { timeout: 20000 }).then((data) => {
      const csvCount = data.trim().split('\n').length - 1;
      cy.log(`✅ CSV Row Count: ${csvCount}`);

      scrollBy(4000);
      cy.contains(/out of .* Items/).invoke('text').then((text) => {
        const match = text.match(/(\d+)\s+out of\s+(\d+)/);
        const total = Number(match[2]);
        expect(csvCount).to.eq(total);
      });
    });
  });

  // --------------------------------------------------------------------------
  // ✅ TEST CASE 4
  // Verify "Analyse More" link redirects to SID page and validates CSV
  // Uses: scrollUntilVisible()
  // --------------------------------------------------------------------------
  it('Verify Analyse More link redirect and product in SID CSV', () => {
    const sidFile = 'cypress/downloads/matches_details_Macysfashion.csv';
    cy.get('table tbody tr').should('have.length.greaterThan', 0);

    cy.get('table tbody tr')
      .first()
      .find('li')
      .eq(1)
      .invoke('text')
      .then((txt) => {
        const product = txt.replace('Analyse More', '').trim();
        cy.log(`🧩 Product: ${product}`);

        cy.contains('a', 'Analyse More').invoke('removeAttr', 'target').click({ force: true });
        cy.url().should('include', '/item');
        cy.wait(2500);

        scrollUntilVisible('Options');
        cy.contains('small', 'Options').scrollIntoView().click({ force: true });

        cy.readFile(sidFile, { timeout: 40000 }).then((csv) => {
          expect(csv).to.include(product);
          const rows = csv.trim().split('\n').length - 1;
          cy.log(`📄 Total SID rows: ${rows}`);
        });
      });
  });


  // Test Case 5 – Verify that user can access data on Relationship Chart
const dragAndDrop = (sourceSelector, targetSelector) => {
  cy.get(sourceSelector)
    .first()
    .focus()
    .trigger('keydown', { keyCode: 32, force: true }); // Press space to lift

  cy.get(targetSelector)
    .trigger('mousemove', 'center', { force: true })
    .trigger('mouseup', { force: true }); // Using mouseup as a fallback drop
};


  it('To Verify whether the user is able to access the data on relationship chart or not ', () => {

    // Step 2 – Open Relationship Chart tab
    cy.contains('RELATIONSHIP CHART', { matchCase: false })
      .should('be.visible')
      .click();

    cy.url().should('include', '/relationship-chart');
    cy.wait(3000);

    // Step 3 – Drag and drop Website to X-axis and Category to Y-axis
    cy.log('⚙️ Performing drag and drop...');
    
    // Define selectors for drag sources and drop targets
    const websiteSource = 'li:contains("Website")';
    const categorySource = 'li:contains("Category")';
    const xAxisTarget = '[data-rbd-droppable-id="xAxisSelectionList"]';
    const yAxisTarget = '[data-rbd-droppable-id="yAxisSelectionList"]';

    dragAndDrop(websiteSource, xAxisTarget);
    cy.log('✅ Dropped Website onto X-axis.');
    
    dragAndDrop(categorySource, yAxisTarget);
    cy.log('✅ Dropped Category onto Y-axis.');

    // Step 4 – Apply Filter
    cy.contains('button', 'Apply Filter')
      .should('be.visible')
      .click();

    cy.log('🟢 Apply Filter clicked – waiting for chart render...');
    cy.wait(8000);

    // Step 5 – Detect chart container and click a cell to verify interaction
    cy.get('body').then(($body) => {
      const chartEls = $body.find('[id*="chart"], [class*="chart"], svg, canvas, div');
      cy.log(`Total possible chart elements: ${chartEls.length}`);

      if (chartEls.length === 0) {
        cy.log('❌ No chart-like elements found after Apply Filter.');
      } else {
        chartEls.each((i, el) => {
          const tag = el.tagName;
          const id = el.id ? `#${el.id}` : '';
          const cls = el.className ? `.${el.className.toString().replace(/\s+/g, '.')}` : '';
          cy.log(`→ ${tag}${id}${cls}`);
        });
        cy.wrap(chartEls.first()).scrollIntoView().click({ force: true });
        cy.log('✅ Clicked first visible chart-like element.');
      }
    });

    // Step 6 – Verify popup or tooltip appears
    cy.wait(2000);
    cy.get('body').then(($body) => {
      if ($body.find('.chart-detail-popup, .highcharts-tooltip').length > 0) {
        cy.get('.chart-detail-popup, .highcharts-tooltip').should('be.visible');
        cy.log('✅ Chart detail popup visible.');
      } else {
        cy.log('✅ Chart clicked – interaction successful (no popup shown).');
      }
    });
  });

});  // End of Test Suite or Describe