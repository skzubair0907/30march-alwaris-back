import { jest, describe, it, expect } from "@jest/globals";

jest.unstable_mockModule("../common/shared-crud/counter.model.js", () => ({
  CounterModel: {},
}));
jest.unstable_mockModule("../common/shared-crud/resourceRepositoryHelpers.js", () => ({
  createCounterFieldHelpers: () => ({}),
  findActiveById: () => {},
  runPagedQuery: jest.fn(),
  softDeleteActiveById: () => {},
  updateActiveById: () => {},
}));

const { BookingModel } = await import("./booking.model.js");
const { toBookingDto } = await import("./booking.dto.js");
const { bookingUpdateSchema } = await import("./booking.validation.js");
const { bookingRepository } = await import("./booking.repository.js");

describe("booking shipment persistence mapping", () => {
  it("keeps all Transvision booking and vessel fields on their matching properties", () => {
    const routePortId = "507f1f77bcf86cd799439011";
    const routeAgentId = "507f1f77bcf86cd799439012";
    const lineId = "507f1f77bcf86cd799439013";
    const vesselId = "507f1f77bcf86cd799439014";
    const source = {
      jobNo: 1001,
      jobDate: "2026-12-10",
      modeOfTransport: "Sea",
      exportImport: "Export",
      status: "Pending",
      defaultCurrency: "AED",
      doValidity: "2026-12-16",
      freeDayExportLineDetention: 7,
      freeDayImportLineDetention: 14,
      freeDayExportDemDetention: 2,
      freeDayImportDemDetention: 3,
      portnetRefNo: "PORTNET-1",
      blPrefixLine: lineId,
      inlandFrom: routePortId,
      inlandFromAgent: routeAgentId,
      portOfLoadingAgent: routeAgentId,
      transshipment1: routePortId,
      transshipment1Agent: routeAgentId,
      transshipment2: routePortId,
      transshipment2Agent: routeAgentId,
      transshipment3: routePortId,
      transshipment3Agent: routeAgentId,
      portOfDestinationAgent: routeAgentId,
      inlandTo: routePortId,
      inlandToAgent: routeAgentId,
      deliveryAgent: routeAgentId,
      deliveryAgentBranch: routeAgentId,
      paymode: "Prepaid",
      detentionTariff: "$",
      nomination: true,
      statusRemarks: "Checked",
      srrMailBody: "Shipment ready",
      shipmentDetails: [{
        generatedReference: "REF-0001",
        doNo: "DO-000001",
        containerNo: "C001",
        qty: 1,
        size: "20",
        type: "GP",
        currency: "AED",
        freightPerContainer: 100,
        thcPerContainer: 20,
        weightPerContainer: 3,
        commodity: "Steel",
        class: "A",
        unNo: "UN1",
        depot: "DEPOT-1",
        gateOfPort: routePortId,
        lineCode: "LINE-1",
        viaNo: "VIA-1",
        rotationNo: "ROT-1",
        ita: "2026-12-12",
        etd: "2026-12-10",
        eta: "2026-12-20",
        cutOff: "2026-12-09",
        cutOffTime: "17:02",
        docCut: "2026-12-08",
        docCutTime: "17:02",
        siCut: "2026-12-07",
        siCutTime: "17:02",
        loadlistCut: "2026-12-06",
        loadlistCutTime: "17:02",
        carrier: routeAgentId,
        vessel: vesselId,
        voyage: "VOY-1",
        netWeight: 2,
        grossWeight: 3,
        volume: 4,
        hbl: "HBL-1",
        remarks: "Keep dry",
        shipmentStatus: "FCL",
        noOfBl: 1,
        portDoNo: "PORT-DO-1",
        shipperName: "Shipper",
        feederVessel: "Feeder",
        feederVoyage: "F-1",
        feederEtd: "2026-12-11",
        commodityDescription: "Steel coils",
        salesDiscount: 5,
        containerLine: lineId,
      }],
    };

    const booking = new BookingModel(source);
    expect(booking.validateSync()).toBeUndefined();
    const plain = booking.toObject();
    expect(plain.doValidity).toBe(source.doValidity);
    expect(plain.inlandFrom.toString()).toBe(routePortId);
    expect(plain.shipmentDetails[0].doNo).toBe("DO-000001");
    expect(plain.shipmentDetails[0].freightPerContainer).toBe(100);
    expect(plain.shipmentDetails[0].feederVoyage).toBe("F-1");
    expect(plain.shipmentDetails[0].containerLine.toString()).toBe(lineId);
  });

  it("returns populated route and vessel references in matching DTO fields", () => {
    const dto = toBookingDto({
      _id: "booking-id", jobNo: 4, jobDate: "2026-12-10", modeOfTransport: "Sea",
      exportImport: "Export", status: "Pending", defaultCurrency: "AED", shipmentDetails: [{
        generatedReference: "REF-0004", doNo: "DO-000004", qty: 1, size: "20", type: "GP",
        vessel: { _id: "vessel-id", vesselName: "Vessel A" }, etd: "2026-12-10", eta: "2026-12-20",
        gateOfPort: { _id: "port-id", portName: "Port A" }, carrier: { _id: "agent-id", vendorName: "Carrier A" },
      }],
      inlandFrom: { _id: "inland-port-id", portName: "Inland Port" },
      inlandFromAgent: { _id: "agent-id", vendorName: "Agent A" },
      blPrefixLine: { _id: "line-id", lineOfBix: "Line A" },
    });

    expect(dto.inlandFrom).toBe("inland-port-id");
    expect(dto.inlandFromName).toBe("Inland Port");
    expect(dto.inlandFromAgent).toBe("agent-id");
    expect(dto.inlandFromAgentName).toBe("Agent A");
    expect(dto.blPrefixLine).toBe("line-id");
    expect(dto.blPrefixLineName).toBe("Line A");
    expect(dto.shipmentDetails[0]).toMatchObject({
      doNo: "DO-000004",
      gateOfPort: "port-id",
      gateOfPortName: "Port A",
      carrier: "agent-id",
      carrierName: "Carrier A",
    });
  });

  it("populates loading and destination ports for booking search results", async () => {
    await bookingRepository.findMany({ page: 1, limit: 50, sortBy: "createdAt", sortDir: "desc" });

    const { runPagedQuery } = await import("../common/shared-crud/resourceRepositoryHelpers.js");
    expect(runPagedQuery).toHaveBeenCalledWith(expect.objectContaining({
      populate: expect.arrayContaining([
        { path: "portOfLoading", select: "portName" },
        { path: "portOfDestination", select: "portName" },
      ]),
    }));
  });

  it("allows clearing optional master selections on booking updates", () => {
    const result = bookingUpdateSchema.safeParse({
      params: { id: "507f1f77bcf86cd799439011" },
      query: {},
      body: { inlandFrom: null, bookingParty: null },
    });
    expect(result.success).toBe(true);
  });
});
