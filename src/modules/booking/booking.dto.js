import { toNumber, toRef, toString } from "../common/shared-crud/dtoMappers.js";

function toBookingDto(booking) {
  if (!booking) return null;

  const incomeDetails = Array.isArray(booking.incomeDetails)
    ? booking.incomeDetails.map((item) => {
        const incomeBillingPartyRef = toRef(item?.incomeBillingParty, [
          "customerName",
          "vendorName",
          "employeeName",
        ]);
        const chargeDescriptionRef = toRef(item?.chargeDescription, [
          "description",
        ]);

        return {
          incomeBillingPartyId: incomeBillingPartyRef.id,
          incomeBillingPartyName: incomeBillingPartyRef.label,
          chargeDescriptionId: chargeDescriptionRef.id,
          chargeDescriptionName: chargeDescriptionRef.label,
          chargedPer: item?.chargedPer || "DOCS",
          qty: item?.qty ?? 1,
          rate: item?.rate ?? 0,
          currency: item?.currency || "AED",
          size: item?.size || "20",
          type: item?.type || "GP",
          amount: item?.amount ?? 0,
          exRate: item?.exRate ?? 1,
          remarks: toString(item?.remarks),
        };
      })
    : [];

  const expenseDetails = Array.isArray(booking.expenseDetails)
    ? booking.expenseDetails.map((item) => {
        const vendorRef = toRef(item?.vendor, ["vendorName"]);
        const chargeDescriptionRef = toRef(item?.chargeDescription, [
          "description",
        ]);

        return {
          vendorId: vendorRef.id,
          vendorName: vendorRef.label,
          chargeDescriptionId: chargeDescriptionRef.id,
          chargeDescriptionName: chargeDescriptionRef.label,
          chargedPer: item?.chargedPer || "DOCS",
          qty: item?.qty ?? 1,
          rate: item?.rate ?? 0,
          currency: item?.currency || "AED",
          size: item?.size || "20",
          type: item?.type || "GP",
          amount: item?.amount ?? 0,
          exRate: item?.exRate ?? 1,
          invoiceNo: toString(item?.invoiceNo),
          date: item?.date || "",
          remarks: toString(item?.remarks),
        };
      })
    : [];

  const computedIncomeTotalInAed = Number(
    incomeDetails
      .reduce((sum, row) => sum + Number(row.amount || 0), 0)
      .toFixed(2),
  );
  const computedExpenseTotalInAed = Number(
    expenseDetails
      .reduce((sum, row) => sum + Number(row.amount || 0), 0)
      .toFixed(2),
  );

  const incomeTotalInAed =
    typeof booking.incomeTotalInAed === "number"
      ? booking.incomeTotalInAed
      : computedIncomeTotalInAed;
  const expenseTotalInAed =
    typeof booking.expenseTotalInAed === "number"
      ? booking.expenseTotalInAed
      : computedExpenseTotalInAed;
  const netAmountInAed =
    typeof booking.netAmountInAed === "number"
      ? booking.netAmountInAed
      : Number((incomeTotalInAed - expenseTotalInAed).toFixed(2));

  const rateAgreedByRef = toRef(booking.rateAgreedBy, ["employeeName"]);
  const bookingPartyRef = toRef(booking.bookingParty, ["customerName"]);
  const kindAttentionRef = toRef(booking.kindAttention, ["employeeName"]);
  const portOfLoadingRef = toRef(booking.portOfLoading, ["portName"]);
  const portOfDestinationRef = toRef(booking.portOfDestination, ["portName"]);
  const portRefs = Object.fromEntries(["inlandFrom", "transshipment1", "transshipment2", "transshipment3", "inlandTo"].map((key) => [key, toRef(booking[key], ["portName"])]));
  const agentRefs = Object.fromEntries(["inlandFromAgent", "portOfLoadingAgent", "transshipment1Agent", "transshipment2Agent", "transshipment3Agent", "portOfDestinationAgent", "inlandToAgent", "deliveryAgent", "deliveryAgentBranch"].map((key) => [key, toRef(booking[key], ["vendorName"])]));
  const blPrefixLineRef = toRef(booking.blPrefixLine, ["lineOfBix"]);
  const termsRef = toRef(booking.terms, ["terms"]);
  const lineOfBixRef = toRef(booking.lineOfBix, ["lineOfBix"]);
  const billingPartyRef = toRef(booking.billingParty, [
    "customerName",
    "vendorName",
    "employeeName",
  ]);

  return {
    id: String(booking._id),
    jobNo: booking.jobNo,
    jobDate: booking.jobDate,
    rateAgreedBy: rateAgreedByRef.id,
    rateAgreedByName: rateAgreedByRef.label,
    bookingParty: bookingPartyRef.id,
    bookingPartyName: bookingPartyRef.label,
    kindAttention: kindAttentionRef.id,
    kindAttentionName: kindAttentionRef.label,
    attention: toString(booking.attention) || kindAttentionRef.label,
    doValidity: booking.doValidity || "",
    freeDayExportLineDetention: booking.freeDayExportLineDetention ?? 0,
    freeDayImportLineDetention: booking.freeDayImportLineDetention ?? 0,
    freeDayExportDemDetention: booking.freeDayExportDemDetention ?? 0,
    freeDayImportDemDetention: booking.freeDayImportDemDetention ?? 0,
    portnetRefNo: toString(booking.portnetRefNo),
    blPrefixLine: blPrefixLineRef.id,
    blPrefixLineName: blPrefixLineRef.label,
    inlandFrom: portRefs.inlandFrom.id,
    inlandFromName: portRefs.inlandFrom.label,
    inlandFromAgent: agentRefs.inlandFromAgent.id,
    inlandFromAgentName: agentRefs.inlandFromAgent.label,
    portOfLoadingAgent: agentRefs.portOfLoadingAgent.id,
    portOfLoadingAgentName: agentRefs.portOfLoadingAgent.label,
    transshipment1: portRefs.transshipment1.id,
    transshipment1Name: portRefs.transshipment1.label,
    transshipment1Agent: agentRefs.transshipment1Agent.id,
    transshipment1AgentName: agentRefs.transshipment1Agent.label,
    transshipment2: portRefs.transshipment2.id,
    transshipment2Name: portRefs.transshipment2.label,
    transshipment2Agent: agentRefs.transshipment2Agent.id,
    transshipment2AgentName: agentRefs.transshipment2Agent.label,
    transshipment3: portRefs.transshipment3.id,
    transshipment3Name: portRefs.transshipment3.label,
    transshipment3Agent: agentRefs.transshipment3Agent.id,
    transshipment3AgentName: agentRefs.transshipment3Agent.label,
    portOfDestinationAgent: agentRefs.portOfDestinationAgent.id,
    portOfDestinationAgentName: agentRefs.portOfDestinationAgent.label,
    inlandTo: portRefs.inlandTo.id,
    inlandToName: portRefs.inlandTo.label,
    inlandToAgent: agentRefs.inlandToAgent.id,
    inlandToAgentName: agentRefs.inlandToAgent.label,
    deliveryAgent: agentRefs.deliveryAgent.id,
    deliveryAgentName: agentRefs.deliveryAgent.label,
    deliveryAgentBranch: agentRefs.deliveryAgentBranch.id,
    deliveryAgentBranchName: agentRefs.deliveryAgentBranch.label,
    paymode: booking.paymode || "Prepaid",
    detentionTariff: booking.detentionTariff || "$",
    nomination: Boolean(booking.nomination),
    statusRemarks: toString(booking.statusRemarks),
    srrMailBody: toString(booking.srrMailBody),
    shipper: booking.shipper,
    consignee: booking.consignee,
    modeOfTransport: booking.modeOfTransport,
    exportImport: booking.exportImport,
    portOfLoading: portOfLoadingRef.id,
    portOfLoadingName: portOfLoadingRef.label,
    portOfDestination: portOfDestinationRef.id,
    portOfDestinationName: portOfDestinationRef.label,
    line: booking.line,
    status: booking.status,
    terms: termsRef.id,
    termsName: termsRef.label,
    lineOfBix: lineOfBixRef.id,
    lineOfBixName: lineOfBixRef.label,
    mbl: booking.mbl,
    orderReference: booking.orderReference,
    defaultCurrency: booking.defaultCurrency,
    billingParty: billingPartyRef.id,
    billingPartyName: billingPartyRef.label,
    shipmentDetails: Array.isArray(booking.shipmentDetails)
        ? booking.shipmentDetails.map((item) => ({
          doNo: toString(item?.doNo),
          gateOfPort: toRef(item?.gateOfPort, ["portName"]).id,
          gateOfPortName: toRef(item?.gateOfPort, ["portName"]).label,
          lineCode: toString(item?.lineCode),
          viaNo: toString(item?.viaNo),
          rotationNo: toString(item?.rotationNo),
          ita: toString(item?.ita),
          cutOff: toString(item?.cutOff),
          cutOffTime: toString(item?.cutOffTime),
          docCut: toString(item?.docCut),
          docCutTime: toString(item?.docCutTime),
          siCut: toString(item?.siCut),
          siCutTime: toString(item?.siCutTime),
          loadlistCut: toString(item?.loadlistCut),
          loadlistCutTime: toString(item?.loadlistCutTime),
          carrier: toRef(item?.carrier, ["vendorName"]).id,
          carrierName: toRef(item?.carrier, ["vendorName"]).label,
          freightPerContainer: toNumber(item?.freightPerContainer, 0),
          thcPerContainer: toNumber(item?.thcPerContainer, 0),
          weightPerContainer: toNumber(item?.weightPerContainer, 0),
          class: toString(item?.class),
          unNo: toString(item?.unNo),
          depot: toString(item?.depot),
          saCode: toString(item?.saCode),
          shipId: toString(item?.shipId),
          scnCode: toString(item?.scnCode),
          shipmentStatus: toString(item?.shipmentStatus || "FCL"),
          noOfBl: toNumber(item?.noOfBl, 0),
          portDoNo: toString(item?.portDoNo),
          shipperName: toString(item?.shipperName),
          feederVessel: toString(item?.feederVessel),
          feederVoyage: toString(item?.feederVoyage),
          feederEtd: toString(item?.feederEtd),
          commodityDescription: toString(item?.commodityDescription),
          salesDiscount: toNumber(item?.salesDiscount, 0),
          containerLine: toRef(item?.containerLine, ["lineOfBix"]).id,
          containerLineName: toRef(item?.containerLine, ["lineOfBix"]).label,
          generatedReference: toString(item?.generatedReference),
          containerNo: toString(item?.containerNo),
          qty: item?.qty ?? 1,
          currency: item?.currency || "AED",
          size: item?.size || "20",
          type: item?.type || "GP",
          commodity: toString(item?.commodity),
          netWeight: toNumber(item?.netWeight, 0),
          grossWeight: toNumber(item?.grossWeight, 0),
          volume: toNumber(item?.volume, 0),
          vessel: toRef(item?.vessel, ["vesselName"]).id,
          vesselName: toRef(item?.vessel, ["vesselName"]).label,
          voyage: toString(item?.voyage),
          etd: item?.etd || "",
          eta: item?.eta || "",
          hbl: toString(item?.hbl),
          remarks: toString(item?.remarks),
        }))
      : [],
    incomeDetails,
    incomeTotalInAed,
    expenseDetails,
    expenseTotalInAed,
    netAmountInAed,
    isDeleted: booking.isDeleted,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

export { toBookingDto };
