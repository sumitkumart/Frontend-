import { expect, test } from '@playwright/test'

test('renders map and custom controls', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/Digital Orthophoto/i)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'WMS orthophoto' })).toBeVisible()
})

test('toggles WMS visibility state', async ({ page }) => {
  await page.goto('/')
  const wmsSwitch = page.getByRole('switch', { name: 'WMS orthophoto' })
  await expect(wmsSwitch).toHaveAttribute('aria-checked', 'true')
  await wmsSwitch.click()
  await expect(wmsSwitch).toHaveAttribute('aria-checked', 'false')
})

test('hydrates AOIs from persisted storage', async ({ page }) => {
  await page.addInitScript(() => {
    const payload = {
      state: {
        wmsVisible: true,
        drawingsVisible: true,
        baseLayer: 'streets',
        features: [
          {
            id: 'test-aoi',
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [7.0, 51.0],
                  [7.1, 51.0],
                  [7.1, 51.1],
                  [7.0, 51.1],
                  [7.0, 51.0],
                ],
              ],
            },
            properties: {
              id: 'test-aoi',
              name: 'Test AOI',
              createdAt: '2024-01-01T00:00:00.000Z',
            },
          },
        ],
        view: { center: [51.4332, 7.0], zoom: 8 },
      },
      version: 1,
    }
    window.localStorage.setItem('aoi-map-storage', JSON.stringify(payload))
  })

  await page.goto('/')
  await expect(page.getByText('Test AOI')).toBeVisible()
})

test('returns mocked geocoding results', async ({ page }) => {
  await page.route('**/nominatim.openstreetmap.org/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { display_name: 'Cologne, Germany', lat: '50.9375', lon: '6.9603' },
        { display_name: 'Cologne Cathedral', lat: '50.9413', lon: '6.9583' },
      ]),
    })
  })

  await page.goto('/')
  await page.getByPlaceholder('Search a place or address').fill('Cologne')
  await page.getByRole('button', { name: 'Go' }).click()
  await expect(page.getByText('Cologne, Germany')).toBeVisible()
  await page.getByText('Cologne, Germany').click()
})
