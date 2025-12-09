class DescriptionGenerator {
    constructor() {
        this.tableBody = document.getElementById('tableBody');
        this.generateBtn = document.getElementById('generateBtn');
        this.addRowBtn = document.getElementById('addRowBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.loadingOverlay = document.getElementById('loadingOverlay');

        this.rows = [];

        this.init();
    }

    init() {
        // Add initial rows
        for (let i = 0; i < 5; i++) {
            this.addRow();
        }

        // Event listeners
        this.generateBtn.addEventListener('click', () => this.generateDescriptions());
        this.addRowBtn.addEventListener('click', () => this.addRow());
        this.copyBtn.addEventListener('click', () => this.copyToClipboard());

        // Handle paste events
        this.setupPasteHandling();
    }

    addRow(description = '', result = '') {
        const row = document.createElement('tr');
        const rowId = Date.now() + Math.random();

        row.innerHTML = `
            <td>
                <textarea class="cell-input description-input" 
                          placeholder="Pega aquí la descripción del producto..."
                          data-row-id="${rowId}">${description}</textarea>
            </td>
            <td class="result-cell">
                <div class="result-content empty" data-row-id="${rowId}">${result || 'Descripción optimizada aparecerá aquí'}</div>
            </td>
            <td style="text-align: center;">
                <button class="delete-btn" data-row-id="${rowId}">🗑️</button>
            </td>
        `;

        this.tableBody.appendChild(row);

        // Add delete handler
        const deleteBtn = row.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => this.deleteRow(row));

        this.rows.push({ id: rowId, row, description, result });
    }

    deleteRow(row) {
        if (this.tableBody.children.length > 1) {
            const rowId = row.querySelector('.delete-btn').dataset.rowId;
            this.rows = this.rows.filter(r => r.id !== parseFloat(rowId));
            row.remove();
        }
    }

    setupPasteHandling() {
        this.tableBody.addEventListener('paste', (e) => {
            const target = e.target;
            if (!target.classList.contains('description-input')) return;

            e.preventDefault();
            const pastedData = e.clipboardData.getData('text');

            // Check if it's multi-line (Excel-like paste)
            const lines = pastedData.split('\n').filter(line => line.trim());

            if (lines.length > 1) {
                // Multi-row paste
                const currentRowIndex = Array.from(this.tableBody.children).indexOf(target.closest('tr'));

                lines.forEach((line, index) => {
                    const rowIndex = currentRowIndex + index;
                    // Take only the first column if pasting from Excel with multiple columns
                    const firstColumn = line.split('\t')[0].trim();

                    if (rowIndex < this.tableBody.children.length) {
                        const input = this.tableBody.children[rowIndex].querySelector('.description-input');
                        input.value = firstColumn;
                    } else {
                        this.addRow(firstColumn);
                    }
                });
            } else {
                // Single line paste
                target.value = pastedData;
            }
        });
    }

    async generateDescriptions() {
        const descriptions = Array.from(document.querySelectorAll('.description-input'))
            .map(input => input.value.trim())
            .filter(desc => desc.length > 0);

        if (descriptions.length === 0) {
            alert('Por favor, ingresa al menos una descripción');
            return;
        }

        this.showLoading(true);
        this.generateBtn.disabled = true;

        try {
            const inputs = document.querySelectorAll('.description-input');

            for (let i = 0; i < inputs.length; i++) {
                const input = inputs[i];
                const description = input.value.trim();

                if (description) {
                    const resultDiv = document.querySelector(`.result-content[data-row-id="${input.dataset.rowId}"]`);

                    const optimizedDescription = await this.generateOptimizedDescription(description);

                    resultDiv.textContent = optimizedDescription;
                    resultDiv.classList.remove('empty');

                    // Update rows data
                    const rowData = this.rows.find(r => r.id === parseFloat(input.dataset.rowId));
                    if (rowData) {
                        rowData.result = optimizedDescription;
                    }
                }
            }
        } catch (error) {
            console.error('Error generating descriptions:', error);
            alert('Error al generar descripciones. Por favor, intenta de nuevo.');
        } finally {
            this.showLoading(false);
            this.generateBtn.disabled = false;
        }
    }

    async generateOptimizedDescription(description) {
        const completion = await websim.chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: `Eres un experto en copywriting para e-commerce. Tu tarea es crear descripciones de productos optimizadas y atractivas.
                
Reglas:
- Genera entre 4 y 6 bullet points
- Destaca los beneficios más importantes del producto
- Usa lenguaje claro y persuasivo
- Enfócate en características que impulsen la compra
- Cada bullet point debe empezar con "• "
- Sé conciso pero impactante
- Optimiza para conversión de ventas
- NO incluyas ningún texto introductorio, saludos, o frases como "Aquí tienes" o similares
- Responde ÚNICAMENTE con los bullet points de la descripción del producto`
                },
                {
                    role: 'user',
                    content: `Crea una descripción optimizada para e-commerce basada en esto:
                
${description}`
                }
            ]
        });

        return completion.content.trim();
    }

    copyToClipboard() {
        const inputs = document.querySelectorAll('.description-input');
        const results = document.querySelectorAll('.result-content');

        let tsvContent = '';

        for (let i = 0; i < inputs.length; i++) {
            const description = inputs[i].value.trim();
            const result = results[i].classList.contains('empty') ? '' : results[i].textContent.trim();

            if (description || result) {
                // Quote the result if it contains newlines to keep them within a single Excel cell
                const quotedResult = result.includes('\n') ? `"${result.replace(/"/g, '""')}"` : result;
                tsvContent += `${description}\t${quotedResult}\n`;
            }
        }

        if (tsvContent) {
            navigator.clipboard.writeText(tsvContent).then(() => {
                // Visual feedback
                const originalText = this.copyBtn.textContent;
                this.copyBtn.textContent = '✓';
                setTimeout(() => {
                    this.copyBtn.textContent = originalText;
                }, 1000);
            });
        }
    }

    showLoading(show) {
        if (show) {
            this.loadingOverlay.classList.remove('hidden');
        } else {
            this.loadingOverlay.classList.add('hidden');
        }
    }
}

// Initialize the app
new DescriptionGenerator();