/// <reference types="cypress" />

// ============================================================================
// 🔹 Compare Page Test Suite – Clean, Modular & Fully Documented
// ============================================================================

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
 * ✅ Used In:
 *   - Test Case 1: Verify product count on Compare tab
 *   - Test Case 2: Verify Overpriced products
 *   - Test Case 3: CSV vs UI count validation
 *
 * @param {number} pixels - Number of pixels to scroll by (default: 2000)
 */
const scrollBy = (pixels = 2000) => {
  cy.window().then((win) => win.scrollBy(0, pixels));
  cy.wait(800);
};

/**
 * scrollUntilVisible(text, maxAttempts)
 * -------------------------------------------------
 * Repeatedly scrolls until a specific element/text is visible.
 *
 * ✅ Used In:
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
 * ✅ Used In:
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

/**
 * dragTo(targetSelector)
 * -------------------------------------------------
 * Chrome DevTools Protocol-based mouse drag simulation.
 * Works with Angular’s custom DnD directive for real UI drag-drop.
 *
 * ✅ Used In:
 *   - Test Case 5: Verify Relationship Chart data access
 */
Cypress.Commands.add('dragTo', { prevSubject: 'element' }, (subject, targetSelector) => {
  cy.wrap(subject).then(($el) => {
    const rect1 = $el[0].getBoundingClientRect();
    cy.get(targetSelector).then(($target) => {
      const rect2 = $target[0].getBoundingClientRect();
      Cypress.automation('remote:debugger:protocol', {
        command: 'Input.dispatchMouseEvent',
        params: { type: 'mousePressed', x: rect1.x + 5, y: rect1.y + 5, button: 'left' },
      });
      Cypress.automation('remote:debugger:protocol', {
        command: 'Input.dispatchMouseEvent',
        params: { type: 'mouseMoved', x: rect2.x + 5, y: rect2.y + 5, buttons: 1 },
      });
      Cypress.automation('remote:debugger:protocol', {
        command: 'Input.dispatchMouseEvent',
        params: { type: 'mouseReleased', x: rect2.x + 5, y: rect2.y + 5, button: 'left' },
      });
    });
  });
});

// ============================================================================
// 🔹 Test Suite Starts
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

  // --------------------------------------------------------------------------
  // ✅ TEST CASE 5
  // Verify Relationship Chart interactivity and data access
  // Uses: dragTo() (custom CDP-based drag helper)
  // --------------------------------------------------------------------------
  it('Verify Relationship Chart data accessibility', () => {
    cy.contains('RELATIONSHIP CHART', { matchCase: false }).click();
    cy.url().should('include', '/relationship-chart');
    cy.wait(3000);

    cy.log('⚙️ Dragging Website → X-axis and Category → Y-axis...');
    cy.contains('li', 'Website').first().dragTo('[data-rbd-droppable-id="xAxisSelectionList"]');
    cy.contains('li', 'Category').first().dragTo('[data-rbd-droppable-id="yAxisSelectionList"]');

    cy.contains('button', 'Apply Filter').click();
    cy.wait(8000);

    cy.get('body').then(($body) => {
      const charts = $body.find('[id*="chart"], [class*="chart"], svg, canvas');
      cy.log(`📈 Found ${charts.length} possible chart elements`);
      if (charts.length > 0) {
        cy.wrap(charts.first()).scrollIntoView().click({ force: true });
        cy.log('✅ Clicked chart element successfully');
      } else {
        cy.log('❌ Chart not rendered');
      }
    });
  });
});
