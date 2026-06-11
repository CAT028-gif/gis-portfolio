from src.process import process_spatial_data


def test_process_spatial_data():
    result = process_spatial_data("test.geojson")
    assert result["status"] == "ok"
    assert result["file"] == "test.geojson"