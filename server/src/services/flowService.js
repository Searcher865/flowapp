class FlowService {
  constructor(flowRepository) {
    this.flowRepository = flowRepository;
  }

  /**
   * Находит Flow по имени, или создает новый, если он не найден.
   * @param {string} name - Имя потока
   * @returns {Promise<{flow: *, isNew: boolean}>}
   */
  async findOrCreate(name) {
    const existingFlow = await this.flowRepository.findByName(name);

    if (existingFlow) {
      return { flow: existingFlow, isNew: false };
    }

    const savedFlow = await this.flowRepository.create({ name });

    return { flow: savedFlow, isNew: true };
  }
}

module.exports = FlowService;