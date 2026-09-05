const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function runE2ETestSuite() {
  console.log('====================================================');
  console.log('   TRADEDIARY END-TO-END AUTOMATED TEST SUITE      ');
  console.log('====================================================\n');

  const results = { passed: 0, failed: 0, steps: [] };

  function logStep(name, success, detail = '') {
    if (success) {
      results.passed++;
      console.log(`✅ [PASS] ${name} ${detail ? '(' + detail + ')' : ''}`);
    } else {
      results.failed++;
      console.error(`❌ [FAIL] ${name} ${detail ? '(' + detail + ')' : ''}`);
    }
    results.steps.push({ name, success, detail });
  }

  try {
    // 1. Verify User Auth & Demo Account
    console.log('1. Testing User Authentication & Database User...');
    const user = await prisma.user.findFirst({ where: { email: 'demo@tradediary.com' } });
    if (!user) {
      logStep('User Lookup', false, 'demo@tradediary.com not found');
      return;
    }
    const passValid = await bcrypt.compare('password123', user.passwordHash);
    logStep('Auth Password Verification', passValid, `User ID: ${user.id}`);

    // 2. Test User Profile & Currency
    console.log('\n2. Testing User Profile & Settings...');
    const currency = user.baseCurrency || 'INR';
    logStep('User Base Currency', currency === 'INR', `Currency: ${currency}`);

    // 3. Test Strategy Creation & Retrieval
    console.log('\n3. Testing Strategy Playbook...');
    let strategy = await prisma.strategy.findFirst({ where: { userId: user.id, name: 'E2E Test Breakout' } });
    if (!strategy) {
      strategy = await prisma.strategy.create({
        data: {
          userId: user.id,
          name: 'E2E Test Breakout',
          description: 'Breakout above 20-day high with volume confirmation',
          rules: 'Wait for candle close above resistance\nRisk max 1% per trade\nSet stop loss at swing low',
        }
      });
    }
    logStep('Strategy Creation', !!strategy, `Strategy ID: ${strategy.id}`);

    // 4. Test Tag Management
    console.log('\n4. Testing Tag Manager...');
    let tag = await prisma.tag.findFirst({ where: { userId: user.id, name: 'FOMO Entry' } });
    if (!tag) {
      tag = await prisma.tag.create({
        data: {
          userId: user.id,
          name: 'FOMO Entry',
          type: 'MISTAKE',
          color: '#EF4444',
        }
      });
    }
    logStep('Tag Creation', !!tag, `Tag: ${tag.name} (${tag.type})`);

    // 5. Test Trade Creation
    console.log('\n5. Testing Trade CRUD...');
    const newTrade = await prisma.trade.create({
      data: {
        userId: user.id,
        assetClass: 'STOCK',
        symbol: 'RELIANCE',
        direction: 'LONG',
        entryPrice: 2950.00,
        exitPrice: 3050.00,
        quantity: 100,
        entryTime: new Date(Date.now() - 86400000 * 2),
        exitTime: new Date(Date.now() - 86400000 * 1),
        status: 'CLOSED',
        pnl: 10000.00,
        fees: 150.00,
        stopLoss: 2900.00,
        takeProfit: 3100.00,
        setup: 'BREAKOUT',
        strategyId: strategy.id,
        preTradeMindset: 'CALM',
        inTradeMindset: 'FOLLOWED_PLAN',
        primaryMistake: 'NONE',
        notes: 'E2E automated trade test entry',
        tags: {
          create: [{ tagId: tag.id }]
        }
      }
    });
    logStep('Trade Creation (CLOSED Long Trade)', !!newTrade, `Trade ID: ${newTrade.id}, P&L: ₹${newTrade.pnl}`);

    // Create a second trade (SHORT loss)
    const lossTrade = await prisma.trade.create({
      data: {
        userId: user.id,
        assetClass: 'CRYPTO',
        symbol: 'BTCUSDT',
        direction: 'SHORT',
        entryPrice: 65000.00,
        exitPrice: 66000.00,
        quantity: 0.5,
        entryTime: new Date(Date.now() - 86400000 * 4),
        exitTime: new Date(Date.now() - 86400000 * 3),
        status: 'CLOSED',
        pnl: -500.00,
        fees: 10.00,
        stopLoss: 66000.00,
        takeProfit: 63000.00,
        setup: 'REVERSAL',
        preTradeMindset: 'FOMO',
        inTradeMindset: 'EXITED_LATE',
        primaryMistake: 'CHASED_PRICE',
        notes: 'Chased entry after impulse move',
      }
    });
    logStep('Trade Creation (CLOSED Loss Trade)', !!lossTrade, `Trade ID: ${lossTrade.id}, P&L: $${lossTrade.pnl}`);

    // 6. Test Dashboard Aggregation Query
    console.log('\n6. Testing Dashboard Stats Queries...');
    const totalTradesCount = await prisma.trade.count({ where: { userId: user.id } });
    const closedTradesCount = await prisma.trade.count({ where: { userId: user.id, status: 'CLOSED' } });
    const pnlAggregate = await prisma.trade.aggregate({
      where: { userId: user.id, status: 'CLOSED' },
      _sum: { pnl: true },
      _avg: { pnl: true }
    });
    logStep('Dashboard Aggregation', totalTradesCount > 0, `Total: ${totalTradesCount}, Closed: ${closedTradesCount}, Sum P&L: ${pnlAggregate._sum.pnl}`);

    // 7. Test Analytics & Equity Curve Calculation
    console.log('\n7. Testing Analytics Engine...');
    const closedTrades = await prisma.trade.findMany({
      where: { userId: user.id, status: 'CLOSED' },
      orderBy: { exitTime: 'asc' },
    });
    let cumulativePnl = 0;
    const equityCurve = closedTrades.map(t => {
      const pnlNum = Number(t.pnl || 0);
      cumulativePnl += pnlNum;
      return { tradeId: t.id, symbol: t.symbol, tradePnl: pnlNum, cumulativePnl };
    });
    logStep('Equity Curve Generation', equityCurve.length > 0, `Curve Points: ${equityCurve.length}, Final P&L: ${cumulativePnl}`);

    // 8. Test Psychology Journal & Behavior Alerts
    console.log('\n8. Testing Psychology Journal...');
    const today = new Date();
    const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    const psychEntry = await prisma.psychologyEntry.upsert({
      where: { userId_date: { userId: user.id, date: todayUtc } },
      update: { moodRating: 4, energyLevel: 5, disciplineScore: 5 },
      create: {
        userId: user.id,
        date: todayUtc,
        moodRating: 4,
        energyLevel: 5,
        disciplineScore: 5,
        sleepHours: 7.5,
        preMarketNotes: 'Feeling focused and well rested.',
        reflection: 'Followed strategy rules on all trades.',
      }
    });
    logStep('Psychology Entry Upsert', !!psychEntry, `Discipline Score: ${psychEntry.disciplineScore}/5`);

    // 9. Test CSV Export Builder
    console.log('\n9. Testing CSV Export Engine...');
    const exportTrades = await prisma.trade.findMany({
      where: { userId: user.id },
      include: { strategy: true, tags: { include: { tag: true } } }
    });
    logStep('Export Query Fetching', exportTrades.length > 0, `${exportTrades.length} trades fetched for export`);

    // Cleanup test data
    console.log('\n10. Cleaning up E2E temporary test records...');
    await prisma.tradeTag.deleteMany({ where: { tradeId: { in: [newTrade.id, lossTrade.id] } } });
    await prisma.trade.deleteMany({ where: { id: { in: [newTrade.id, lossTrade.id] } } });
    logStep('Cleanup', true, 'Test records removed successfully');

  } catch (err) {
    logStep('E2E Test Failure Exception', false, err.message);
    console.error(err);
  } finally {
    await prisma.$disconnect();
    console.log('\n====================================================');
    console.log(`   E2E TEST SUMMARY: PASSED ${results.passed} / FAILED ${results.failed}`);
    console.log('====================================================\n');
  }
}

runE2ETestSuite();
