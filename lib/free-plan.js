import { USER_LIMIT, GLOBAL_LIMIT } from './ai-quiz.js';
// Current commercial access policy, not an authentication or permissions bypass.
// AI request enforcement remains in the existing server-side quota reservation.
export function freePlan(){
  return {
    id:'free', name:'QuizHex Free', currency:null, monthlyPrice:0,
    standardModes:['classic','conquest','arcade','interactive'],
    officialPacks:true, normalMultiplayer:true, manualCreatorTools:true,
    paidPlansAvailable:false, realMoneyPurchases:false,
    ai:{requiresDiscord:true,requestsPerAccountPerMonth:USER_LIMIT,sharedMonthlyRequests:GLOBAL_LIMIT,cooldownSeconds:60,resetTimezone:'UTC'},
    accountFeatures:['career','ranked','cloud-drafts','community-publishing'],
    limitsApply:true
  };
}
